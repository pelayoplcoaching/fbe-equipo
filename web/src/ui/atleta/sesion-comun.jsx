import { modoCelebrar } from '../../logica/trato.js';
import { useMarcaPagina } from '../marca-pagina.js';
import { useEffect, useRef, useState } from 'preact/hooks';
import { leerAjustes, guardarAjustes, soloBotones } from '../ajustes.js';
import { faseRespira, retrasoRespira } from '../../logica/respira.js';
import { sinMovimiento } from '../transiciones.js';
import { Icono, useApp, DegradadoAro } from '../comunes.jsx';
import { propuestaSerie, sugerenciaProgresion, esBarra, mmss, esTopBackoff, propuestaBackoff, tieneDetalle, objetivoSerie } from '../../logica/calculos.js';
import { hablar, prepararVoz } from '../voz.js';
import { fraseCuenta } from '../../logica/voz.js';
import { vibrar } from '../hapticos.js';
import { contexto, sonarFBE, salida, ocupar, empezarPaisaje } from '../sonido.js';
import { avisoDescanso, fraseQueda, volumenDe } from '../../logica/sonido.js';
import { LOBO_CAJA, loboD } from '../lobo-trazo.js';
import { descansoEnCurso } from '../en-curso.js';
import { lanzarConfeti } from '../confeti.js';
import { pistaManda, pistaSono, pistaFinal, prepararPista, pistaActiva } from '../pista-descanso.js';
import { ajustarDescanso, reanudarDescanso, fraseTrasPista, avisoTrasCambio, esUltima } from '../../logica/pista.js';
import { sonarVozCoach, vocesListas } from '../voces-coach.js';
import { Placas } from '../Herramientas.jsx';
import { Imagen, hayImagen } from '../Imagen.jsx';
import { num } from '../../logica/calculos.js';
import { claseDeBarra } from '../../logica/barras.js';
import { discosCon } from '../../logica/teclado.js';
import { Travesia } from './TravesiaTarjeta.jsx';
import { Apuntes } from './ApuntesTarjeta.jsx';
import { pesoNum, etiquetaPeso, vista, redondearCarga, enLibras } from '../../logica/unidades.js';
import { ajusteEnVivo, ajustePrimeraSerie, repsSiguiente, ajusteCarga } from '../../logica/ajuste-vivo.js';
import { Cartel, LuzBorde, useTumbado, useForma } from './DescansoGrande.jsx';
import { formaPastilla } from '../../logica/descanso-vista.js';
// (v0.259, D6, P: 'primera_serie') FBE Esencial: la segunda serie sale de cómo fue la primera (ajustePrimeraSerie). Lo pone
// la sesión al pintarse (quien va por su cuenta, con la clave encendida); vale para todo lo de esa sesión (tarjetas y enfoque).
let PRIMERA = false;
export const fijarPrimeraSerie = (v) => { PRIMERA = !!v; };
// (capítulo de carga) quien va por su cuenta: sus kilos los pone la app, no un coach (lo pone la sesión, como lo de arriba)
let SUYO = false;
export const fijarPorSuCuenta = (v) => { SUYO = !!v; };

// Piezas compartidas por la sesión (lista) y el modo enfoque

// (v0.208) El sonido, la vibración, celebrar, la pantalla encendida y el reloj, en sesion-audio.js (ligero: lo usan
// pantallas que se abren al arrancar); aquí se siguen exportando, como siempre
export { RPES, COLOR_DISCO, SONIDOS_DESCANSO, contextoAudio, prepararAudio, pitar, tono, sonarSerie, sonarFinSesion, sonarEjercicio, vibrarAviso, vibrarCorto, celebrar, usePantallaEncendida, useAhora, aNumero, problemaSerie } from './sesion-audio.js';
import { RPES, COLOR_DISCO, SONIDOS_DESCANSO, contextoAudio, prepararAudio, pitar, tono, sonarSerie, sonarFinSesion, sonarEjercicio, vibrarAviso, vibrarCorto, celebrar, usePantallaEncendida, useAhora, aNumero } from './sesion-audio.js';
import { avisaAlMovil, esApp } from '../nativo.js';

// ---------- temporizador de descanso: un disco que se vacía ----------
// v0.39: con la app en segundo plano (Spotify o YouTube delante, la pantalla bloqueada), el iPhone la congela y no
// puede sonar. Por eso, al empezar el descanso (y con cada +15 / −15), se programa un aviso al móvil para cuando
// acabe (migración 025); si suena aquí, con la app delante, se anula, y también al saltarlo o cerrarlo. Si la app
// vuelve tarde (el aviso ya sonó en el móvil), no suena otra vez.
// v0.62: con «Avisar aunque bloquees el móvil», el pitido del final y la cuenta atrás los pone la pista del descanso (suena
// aunque la página esté congelada): aquí solo se vibra y, si la página sigue viva, la voz del móvil dice la serie siguiente
// (sin repetir lo que ya haya dicho la pista). Si su aviso ha sonado, se anula el aviso al móvil aunque la app no esté
// delante. Desde la pantalla de bloqueo se puede pausar el descanso (pausa: los ms que quedaban): aquí sale «en pausa» y
// «Seguir».
const conAvisoAlMovil = avisaAlMovil;
// v0.63: toca (logica/ahora-toca.js): con el descanso en marcha, la tarjeta «Ahora toca» con lo que viene; al tocarla,
// alToca(id, numero) lleva a esa serie (con el teclado en los kilos)
// (v0.210, rendimiento) El arco del descanso y su punta, sin transición: antes avanzaban con una transición de 260 ms
// encadenada cada 250 ms y el navegador recalculaba estilos, recolocaba y repintaba en cada fotograma de todo el descanso
// (en un móvil lento, un tercio del trabajo de la página mientras esperas). Ahora avanzan a saltos de un cuarto de
// segundo, con el resto del reloj (un par de píxeles cada vez: se ve seguido) y solo un salto grande (±15 s, pausa o
// seguir) se anima, con la clase «arco-suave».
function ArcoDescanso({ q, frac, R, C }) {
  return (
    <>
      <circle class="arco" style={{ stroke: 'url(#aro-descanso)' }} cx="100" cy="100" r={R} stroke-dasharray={C} stroke-dashoffset={C * (1 - frac)} transform="rotate(-90 100 100)" />
      {q > 0 && frac > 0 && frac < 1 && <g class="arco-punta" style={{ transform: `rotate(${360 * frac}deg)` }}><circle cx="100" cy={100 - R} r="5" /></g>}
    </>
  );
}

// (Widgets) el último toque del descanso en vivo, para no hacerlo dos veces si hay dos relojes montados
let ultimoVivo = 0;
export function Temporizador({ fin, total, prioridad, texto, voz = null, aviso = null, tras = null, inicio = null, pausa = null, pausadoEn = null, cambia = false, ultimoEj = false, alCambiar, clase = '', toca = null, alToca = null, discoMinimo = undefined, sesionId = null, ejercicio = null, empuje = null }) {
  const { api, atleta } = useApp() || {};
  const ahora = useAhora(250);
  const finRef = useRef(fin);
  finRef.current = fin;
  const pausado = Number.isFinite(pausa);
  // (v0.210, rendimiento) Un salto grande del arco (±15 s, pausa o seguir) se anima un momento; el avance de cada cuarto
  // de segundo, no (ArcoDescanso)
  const [suave, setSuave] = useState(false);
  const yaPintado = useRef(false);
  useEffect(() => {
    if (!yaPintado.current) { yaPintado.current = true; return undefined; }
    setSuave(true);
    const t = setTimeout(() => setSuave(false), 700);
    return () => clearTimeout(t);
  }, [fin, total, pausado]);
  const quedan = pausado ? Math.max(0, pausa / 1000) : Math.max(0, (fin - ahora) / 1000);
  const avisado = useRef(false);
  const programado = useRef(false);
  useEffect(() => {
    // (en pausa, fuera el aviso al móvil; al seguir, con su final nuevo, se vuelve a programar)
    if (pausado) { if (conAvisoAlMovil() && programado.current) { programado.current = false; api?.cancelarDescanso?.(); } return undefined; }
    if (!api?.programarDescanso || !conAvisoAlMovil()) return undefined;
    // (acabado a mano, p. ej. −15 con 10 s desde la pantalla de bloqueo: el aviso de antes llegaría tarde. Con la app delante
    // avisa ella y se anula; si no, que avise ya. La misma regla que para la píldora: avisoTrasCambio)
    if (fin <= Date.now()) {
      if (programado.current) {
        const r = avisoTrasCambio({ fin }, Date.now(), { visible: document.visibilityState === 'visible' });
        if (r.cancelar) { programado.current = false; api.cancelarDescanso?.(); } else api.programarDescanso(r.programar, aviso || texto);
      }
      return undefined;
    }
    // (un momento después: con varios +15 seguidos, solo el último). v0.62: con la carga propuesta, si se sabe
    const t = setTimeout(() => { programado.current = true; api.programarDescanso(fin, aviso || texto); }, 700);
    return () => clearTimeout(t);
    // (v0.64: también si cambia lo que viene después, p. ej. al dejar un ejercicio para luego en mitad del descanso)
  }, [fin, pausado, aviso || texto]);
  // Al quitarse el temporizador (saltar, cerrar), fuera el aviso. v0.52: si se sale de la sesión con el descanso en
  // marcha, lo sigue llevando la píldora «Sesión en curso» (y el aviso al móvil se queda)
  useEffect(() => () => { if (programado.current && !descansoEnCurso(atleta?.id, finRef.current)) api?.cancelarDescanso?.(); }, []);
  // (Widgets, 11/12/2026) En la app de iPhone, el descanso también en la pantalla bloqueada, la isla dinámica y el reloj
  // (Live Activity: ui/widgets-app.js), con la serie que viene; en pausa o al acabar, se quita. Lo que se toca allí (+30 s,
  // Saltar) llega como «fbe-descanso» y se hace aquí igual que con los botones de la pantalla.
  useEffect(() => {
    if (!esApp()) return undefined;
    if (pausado || !(fin > Date.now())) { import('../widgets-app.js').then((m) => m.descansoFuera()).catch(() => {}); return undefined; }
    const t = setTimeout(() => import('../widgets-app.js').then((m) => m.descansoVivo({ fin, inicio: fin - (Number(total) || 0) * 1000, serie: toca?.serie, ejercicio: toca?.nombre, ahora: toca?.carga })).catch(() => {}), 400);
    return () => clearTimeout(t);
  }, [fin, pausado, toca?.serie, toca?.nombre, toca?.carga]);
  useEffect(() => () => { if (esApp() && !descansoEnCurso(atleta?.id, finRef.current)) import('../widgets-app.js').then((m) => m.descansoFuera()).catch(() => {}); }, []);
  const vivoRef = useRef(null);
  useEffect(() => {
    const al = (e) => { const a = e?.detail?.accion; if (a && Date.now() - ultimoVivo > 600) { ultimoVivo = Date.now(); vivoRef.current?.(a); } };
    window.addEventListener('fbe-descanso', al);
    return () => window.removeEventListener('fbe-descanso', al);
  }, []);
  useEffect(() => {
    if (quedan <= 0 && !avisado.current) {
      avisado.current = true;
      const tarde = Date.now() - fin > 4000; // la app estaba congelada: ya avisó el móvil
      const manda = pistaManda(fin);
      if ((document.visibilityState === 'visible' || pistaSono(fin)) && programado.current) { programado.current = false; api?.cancelarDescanso?.(); }
      if (!tarde) {
        if (manda) vibrarAviso(); else pitar();
        // (sonido, tanda 3) la frase del coach, con su voz («Última serie» o «¡Vamos!»), si la ha grabado; si no, (tanda 1) si
        // toca otro ejercicio, su aviso propio, detrás
        const conCoach = !manda && vocesListas();
        if (conCoach) setTimeout(() => sonarVozCoach(...(esUltima(voz) ? ['ultima', 'vamos'] : ultimoEj ? ['ultimo_ejercicio', 'vamos'] : ['vamos', 'fin_descanso'])), 650);
        else if (cambia && !manda) setTimeout(() => sonarFBE('ejercicio'), 1100);
        // v0.48: con el entrenador por voz, lo que toca ahora («Serie 3 de press banca: 80 kilos por 6»); v0.62: si ha avisado
        // la pista, después de su aviso y sin repetir lo que haya dicho; (sonido) tras la frase del coach, si ha sonado
        if (leerAjustes().voz) {
          const frase = manda ? fraseTrasPista(voz, pistaFinal(fin)) : (voz || (conCoach ? '' : '¡Vamos!'));
          if (frase) setTimeout(() => hablar(frase), manda ? 1800 : conCoach ? 2300 : leerAjustes().sonido ? 900 : 0);
        }
      }
    }
    if (quedan > 0) avisado.current = false;
  }, [quedan <= 0]);
  // Como FBE Timer: un pitido corto en cada uno de los 3 últimos segundos
  const segundo = Math.ceil(quedan);
  const contado = useRef(null);
  useEffect(() => {
    const a = leerAjustes();
    // (v0.62: la cuenta la lleva la pista del descanso, si suena; en pausa, nada)
    if (pausado || pistaManda(fin)) { contado.current = segundo; return; }
    // Con el entrenador por voz, la cuenta se dice (a los 10 y en los 3 últimos); si no, los pitidos de siempre
    if (a.voz && contado.current !== segundo && fraseCuenta(segundo) && (segundo === 10 ? total > 20 : true)) {
      hablar(fraseCuenta(segundo));
      if (segundo <= 3) vibrarCorto(80);
    } else if (segundo >= 1 && segundo <= 5 && contado.current !== segundo && a.cuentaAtras && (segundo <= 3 || total >= 20)) {
      // (sonido, tanda 1) la cuenta atrás que sube: los cinco últimos segundos, cada uno más agudo (en descansos cortos, tres)
      sonarFBE('cuenta', { segundo });
      if (segundo <= 3) vibrarCorto(80);
    } else if (contado.current !== segundo && contado.current != null) {
      // (sonido, tanda 1) los avisos de dentro del descanso: a la mitad y a falta de diez segundos (si no lo dice la voz)
      const av = avisoDescanso(segundo, total);
      if (av && !(av === 'diez' && a.voz)) sonarFBE(av);
      // (belleza 523, v0.298) tres, dos, uno, en la mano: los tres últimos segundos se sienten aunque la cuenta atrás no
      // suene (sin la voz ni «Cuenta atrás» puestas). Donde el móvil sabe vibrar solo: en el iPhone, sin un toque del
      // dedo no hay vibración que valga, y allí lo dicen el aro del ✓ y la luz del borde
      if (segundo >= 1 && segundo <= 3) vibrarCorto(60);
    }
    contado.current = segundo;
  }, [segundo]);
  useEffect(() => {
    if (quedan > 0) return undefined;
    const t = setTimeout(() => alCambiar(null), 6000);
    return () => clearTimeout(t);
  }, [quedan <= 0]);
  // v0.50: el temporizador va en la página, debajo del ejercicio; si se queda fuera de la vista al desplazarse,
  // una píldora flotante con lo que queda (al tocarla, vuelve a él). Con IntersectionObserver, sin escuchar el scroll.
  // En el modo enfoque, que es una pantalla aparte, no hace falta.
  const caja = useRef(null);
  const [fuera, setFuera] = useState(false);
  const conPildora = !clase.includes('en-enfoque');
  useMarcaPagina('hay-descanso', conPildora && fuera);
  // (5/12/2026, belleza 6.47) con el reloj grande a la vista, los avisos suben arriba y dejan ver la cuenta atrás
  useMarcaPagina('fb6-reloj-visto', conPildora && !fuera && quedan > 0);
  useEffect(() => {
    const el = caja.current?.querySelector('.reloj-descanso');
    if (!conPildora || !el || typeof IntersectionObserver === 'undefined') return undefined;
    // (la cabecera de la sesión va pegada arriba: lo que queda debajo de ella no se ve)
    // (en iOS el aviso puede llegar con el anillo aún medio fuera: cuenta como fuera si se ve menos de una cuarta parte)
    const io = new IntersectionObserver(([e]) => setFuera(!e.isIntersecting || e.intersectionRatio < 0.25), { rootMargin: '-64px 0px -8px 0px', threshold: [0, 0.25, 0.5] });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const volver = () => {
    const quieto = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    caja.current?.scrollIntoView({ block: 'center', behavior: quieto ? 'auto' : 'smooth' });
    setTimeout(() => caja.current?.querySelector('.saltar')?.focus({ preventScroll: true }), quieto ? 0 : 350);
  };
  // v0.52: «Respira» (se recuerda en el móvil): un círculo que crece al inspirar (4 s) y encoge al soltar (6 s), contado
  // desde que empezó el descanso; el texto «Inspira» / «Suelta» no se anuncia (la cuenta sigue mandando). Con «reducir
  // movimiento», solo el texto.
  const [respira, setRespira] = useState(() => leerAjustes().respira === true);
  // (revisión: el ciclo cuenta desde el inicio de cada descanso, que viaja con él y no cambia con ±15 s ni ±1 min; el
  // temporizador de un mismo ejercicio se reutiliza de una serie a otra, así que no vale lo del primer pintado)
  // (sin él, de un descanso de antes de esta versión, el que sale de su final y su duración)
  const inicioR = inicio || fin - total * 1000;
  const cambiarRespira = () => { const v = !respira; vibrar('elegir'); setRespira(v); guardarAjustes({ ...leerAjustes(), respira: v }); };
  // «La travesía»: el juego del descanso, a pantalla completa (su trozo se pide al abrirlo). Si estaba jugando cuando acabó
  // el descanso anterior, se abre solo en este; si lo cerró a mano, ya no (hasta que vuelva a darle a «Jugar»). En
  // descansos muy cortos no se abre solo: no da tiempo a nada.
  const [juego, setJuego] = useState(false);
  // «Apuntes»: algo que aprender en el descanso (del ejercicio del que se descansa y de las guías). Como el juego: si
  // estaba leyendo al acabar el descanso anterior, se abre solo en este. O el juego o los apuntes, no los dos.
  const [apunte, setApunte] = useState(false);
  useEffect(() => {
    if (pausado || (fin - Date.now()) / 1000 <= 20) return;
    const a = leerAjustes();
    if (a.juegoDescanso) setJuego(true); else if (a.apunteDescanso) setApunte(true);
  }, [inicioR]);
  const jugar = () => { vibrar('toque'); setApunte(false); setJuego(true); guardarAjustes({ ...leerAjustes(), juegoDescanso: true, apunteDescanso: false }); };
  const cerrarJuego = (motivo) => { setJuego(false); if (motivo === 'salir') guardarAjustes({ ...leerAjustes(), juegoDescanso: false }); };
  const aprender = () => { vibrar('toque'); setJuego(false); setApunte(true); guardarAjustes({ ...leerAjustes(), apunteDescanso: true, juegoDescanso: false }); };
  const cerrarApunte = (motivo) => { setApunte(false); if (motivo === 'salir') guardarAjustes({ ...leerAjustes(), apunteDescanso: false }); };
  const fase = respira && quedan > 0 && !pausado ? faseRespira((ahora - inicioR) / 1000) : null;
  const quietoRespira = sinMovimiento();
  // (sonido 2, tanda 7) el paisaje sonoro del descanso (si se ha elegido): suena mientras queden más de 4 s y no esté en pausa
  // ni lo lleve la pista del móvil bloqueado
  const conPaisaje = quedan > 4 && !pausado && !!leerAjustes().paisajeDescanso && !pistaManda(fin);
  useEffect(() => {
    if (!conPaisaje) return undefined;
    contexto();
    return empezarPaisaje(leerAjustes().paisajeDescanso);
  }, [conPaisaje, inicioR]);
  // (sonido, tanda 1) con «Respira», un soplo que sube al inspirar y baja al soltar (lo que quede de esa fase)
  const faseClave = fase ? `${fase.ciclo}-${fase.fase}` : null;
  useEffect(() => {
    if (!fase || pistaManda(fin)) return;
    sonarFBE(fase.fase === 'inspira' ? 'respira-dentro' : 'respira-fuera', { dura: (1 - fase.avance) * (fase.fase === 'inspira' ? 4 : 6) });
  }, [faseClave]);
  // (sonido, tanda 1) «¿Cuánto queda?»: dos toques seguidos en el reloj lo dicen en voz alta (aunque la voz esté apagada)
  const ultimoToque = useRef(0);
  const tocarReloj = (ev) => {
    if (ev.target.closest?.('button') || !(quedan > 0)) return;
    const t = Date.now();
    if (t - ultimoToque.current < 380) { ultimoToque.current = 0; hablar(fraseQueda(quedan), { forzar: true }); vibrar('elegir'); }
    else ultimoToque.current = t;
  };
  // (el retraso de la animación se fija cuando aparece el círculo, con lo que lleva el descanso en ese momento: cambiarlo
  // después la haría saltar; y un círculo nuevo, por cada descanso)
  const ponerRetraso = (el) => { if (el && !el.dataset.retraso) { el.dataset.retraso = '1'; el.style.animationDelay = `${retrasoRespira((Date.now() - inicioR) / 1000)}s`; } };
  const R = 88, C = 2 * Math.PI * R;
  const frac = total ? Math.min(1, quedan / total) : 0;
  // (belleza 521 y 522, v0.298) El descanso se ve donde vas a tocar: la serie que toca se va llenando de izquierda a derecha
  // y su ✓ lleva el aro del descanso; al acabar, el ✓ llama una vez. Es un indicador de estado: avanza a saltos (cada
  // cuarto de segundo, como el reloj) y solo se toca esa fila. En el modo enfoque no hay fila que marcar.
  const filaQueToca = useRef(null);
  const soltarFila = () => { const f = filaQueToca.current; if (f) { f.style.removeProperty('--sj-d'); f.removeAttribute('data-sj-descansa'); f.removeAttribute('data-sj-toca'); } filaQueToca.current = null; };
  const llevado = total ? Math.round((1 - frac) * 400) / 400 : 0;
  useEffect(() => {
    if (clase.includes('en-enfoque') || typeof document === 'undefined') return;
    const f = document.querySelector('.sesion-vista .serie.siguiente:not(.hecha)');
    if (filaQueToca.current && filaQueToca.current !== f) soltarFila();
    if (!f) return;
    filaQueToca.current = f;
    f.style.setProperty('--sj-d', String(llevado));
    f.toggleAttribute('data-sj-descansa', quedan > 0);
    f.toggleAttribute('data-sj-toca', quedan <= 0);
  });
  useEffect(() => soltarFila, []);
  const este = () => ({ fin, total, prioridad, texto, voz, aviso, tras, inicio: inicioR, empuje, cambia, ultimoEj, ...(pausado ? { pausa, pausadoEn } : {}) });
  // (Widgets) +30 s y Saltar desde la pantalla bloqueada, como los botones de aquí
  vivoRef.current = (accion) => { if (accion === 'mas30') alCambiar(ajustarDescanso(este(), 30)); else if (accion === 'saltar') alCambiar(null); };
  const ajustar = (s) => {
    alCambiar(ajustarDescanso(este(), s));
    sonarFBE(s > 0 ? 'mas-15' : 'menos-15');   // (sonido, tanda 1) sube o baja
    // (diseño, tanda 49) la cuenta da un golpe hacia arriba (más tiempo) o hacia abajo (menos)
    if (!sinMovimiento()) { try { caja.current?.querySelector('.cuenta')?.animate?.([{ transform: `translateY(${s > 0 ? -9 : 9}px) scale(1.1)` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2, 1.3, .35, 1)' }); } catch { /* */ } }
  };
  // (diseño, tanda 22) Deslizar el dedo de lado sobre el reloj suma tiempo (a la derecha) o lo quita (a la izquierda):
  // 15 s cada 28 px, con un toque en cada salto. De arriba abajo la página sigue desplazándose como siempre. Lo que se
  // va ajustando se encadena aquí mismo (entre dos pintados, este() aún no lo sabe). «−15 s» y «+15 s» siguen ahí.
  const dial = useRef(null);
  const gestoDial = quedan > 0 ? {
    onPointerDown: (e) => {
      if (e.button > 0 || soloBotones() || e.target.closest?.('button')) return;
      dial.current = { id: e.pointerId, x: e.clientX, y: e.clientY, pasos: 0, activo: false, ultimo: este() };
    },
    onPointerMove: (e) => {
      const g = dial.current;
      if (!g || g.id !== e.pointerId) return;
      const dx = e.clientX - g.x, dy = e.clientY - g.y;
      if (!g.activo) {
        if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
        g.activo = true;
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* */ }
        e.currentTarget.classList.add('girando');
      }
      const pasos = Math.trunc(dx / 28);
      if (pasos === g.pasos) return;
      const s = (pasos - g.pasos) * 15;
      g.pasos = pasos;
      g.ultimo = ajustarDescanso(g.ultimo, s);
      alCambiar(g.ultimo);
      vibrar('elegir');
      sonarFBE(s > 0 ? 'mas-15' : 'menos-15');
    },
    onPointerUp: (e) => { dial.current = null; e.currentTarget.classList.remove('girando'); },
    onPointerCancel: (e) => { dial.current = null; e.currentTarget.classList.remove('girando'); },
  } : {};
  const conPista = quedan > 0 && pistaManda(fin);
  // (tacto 207) El modo cartel: con el móvil tumbado sale solo (y se va al enderezarlo); con su botón, se queda puesto de un
  // descanso a otro hasta que se cierra (como «Jugar» y «Aprender»). El juego y los apuntes, que ya llenan la pantalla, mandan
  const [cartel, setCartel] = useState(() => leerAjustes().cartel === true);
  const tumbado = useTumbado();
  const [sinCartel, setSinCartel] = useState(false);
  useEffect(() => { if (!tumbado) setSinCartel(false); }, [tumbado]);
  const abrirCartel = () => { setCartel(true); setSinCartel(false); guardarAjustes({ ...leerAjustes(), cartel: true }); vibrar('elegir'); };
  const cerrarCartel = () => { vibrar('toque'); if (cartel) { setCartel(false); guardarAjustes({ ...leerAjustes(), cartel: false }); } if (tumbado) setSinCartel(true); };
  const conCartel = (cartel || (tumbado && !sinCartel)) && !juego && !apunte;
  // (tacto 209) La pastilla cambia de forma: «Hecha» nada más marcar la serie, lo que queda y, al acabar, lo que toca
  const forma = formaPastilla({ quedan, pausado, desdeInicioMs: ahora - inicioR, toca });
  const pastilla = useRef(null);
  useForma(pastilla, conPildora && fuera ? forma.estado : null);
  const color = COLOR_DISCO[prioridad] || 'var(--morado)';
  const r2 = 9, c2 = 2 * Math.PI * r2;
  return (
    <>
    <div ref={caja} class={`temporizador ${clase} ${quedan <= 0 ? 'fin' : ''} ${quedan > 0 && segundo <= 3 && !pausado ? 'ultimos' : ''}`} role="timer" aria-live="off" aria-label="Descanso" style={{ '--c-disco': color }}
      data-sd-diez={quedan > 0 && segundo <= 10 && !pausado ? '' : undefined} data-sd-pausa={pausado && quedan > 0 ? '' : undefined}>
      {/* (tacto 207) verlo en grande */}
      {quedan > 0 && !conCartel && <button type="button" class="ct-abrir" onClick={abrirCartel} aria-label="Ver el descanso en grande (modo cartel)" title="Modo cartel: la cuenta atrás a toda pantalla, para verla de lejos"><Icono n="ampliar" /></button>}
      <div class="temporizador-cab">
        <span class="temporizador-etq">{quedan > 0 ? (pausado ? 'Descanso en pausa' : 'Descanso') : 'Descanso terminado'}</span>
        {!(quedan > 0 && toca) && <span class="que">{quedan > 0 ? `Después: ${texto}` : `Ahora: ${texto}`}</span>}
      </div>
      <div class={`reloj-descanso ${fase ? 'respirando' : ''} ${quedan > 0 ? 'con-dial' : ''} ${suave ? 'arco-suave' : ''}`} {...gestoDial} onClick={tocarReloj}>
        {fase && !quietoRespira && <span key={inicioR} ref={ponerRetraso} class="respira-circulo" aria-hidden="true" />}
        <svg viewBox="0 0 200 200" aria-hidden="true">
          <DegradadoAro id="aro-descanso" gira />
          <circle class="carril" cx="100" cy="100" r={R} />
          {/* (5/12/2026, belleza 11.10) una marca por minuto en la esfera (de 2 a 10 minutos) */}
          {quedan > 0 && total >= 120 && total <= 600 && total % 60 === 0 && <circle class="fbA11-marcas" cx="100" cy="100" r={R - 13} pathLength={total / 60} stroke-dasharray=".022 .978" stroke-dashoffset=".011" transform="rotate(-90 100 100)" />}
          {/* (diseño, tanda 44) la punta del arco, con luz, mientras corre; una onda en cada uno de los tres últimos segundos;
              y, al terminar, el aro se cierra de un trazo, salen los rayos y dos ondas (el lobo llama) */}
          <ArcoDescanso q={quedan} frac={frac} R={R} C={C} />
          {quedan > 0 && segundo <= 3 && !pausado && <circle key={segundo} class="onda-segundo" cx="100" cy="100" r={R} />}
          {quedan <= 0 && (
            <g class="descanso-cierre">
              <circle class="cierre-arco" style={{ stroke: 'url(#aro-descanso)' }} cx="100" cy="100" r={R} pathLength="1" transform="rotate(-90 100 100)" />
              <circle class="cierre-luna" cx="100" cy="100" r={R - 8} />
              {[0, 1].map((i) => <circle key={i} class="cierre-onda" cx="100" cy="100" r={R} style={{ '--i': i }} />)}
              <g class="cierre-rayos">{Array.from({ length: 12 }, (_, i) => <line key={i} x1="100" y1="-2" x2="100" y2="-13" transform={`rotate(${i * 30} 100 100)`} />)}</g>
            </g>
          )}
        </svg>
        <div class="reloj-centro">
          {quedan <= 0 && <svg class="vamos-lobo" viewBox={LOBO_CAJA} aria-hidden="true"><path fill-rule="evenodd" d={loboD()} /></svg>}
          <div class="cuenta num" role="timer" aria-label={quedan > 0 ? `Descanso${pausado ? ' en pausa' : ''}: quedan ${Math.ceil(quedan)} segundos` : 'Descanso terminado'}>{quedan > 0 ? mmss(quedan) : '¡Vamos!'}</div>
          {quedan > 0 && total > 0 && !fase && <div class="de num">de {mmss(total)}</div>}
          {fase && <div class={`respira-texto ${fase.fase}`} aria-hidden="true">{fase.texto}</div>}
        </div>
      </div>
      {quedan > 0 && toca && <AhoraToca ahora={toca} alTocar={alToca} discoMinimo={discoMinimo} />}
      {conPista && <p class="pista-activa peq"><Icono n="candado" />{pausado ? 'En pausa desde la pantalla de bloqueo' : 'Te avisa aunque bloquees el móvil'}</p>}
      {quedan > 0 && !pausado && (
        <div class="descanso-extras">
          <button type="button" class="respira-boton" aria-pressed={respira ? 'true' : 'false'} onClick={cambiarRespira} title="Un círculo para acompasar la respiración mientras descansas">
            <Icono n="sueno" />Respira
          </button>
          {atleta?.id && (
            <button type="button" class="respira-boton jugar-boton" onClick={jugar} title="La travesía: un juego para el descanso. Se cierra solo cuando toca la siguiente serie">
              <Icono n="play" />Jugar
            </button>
          )}
          {atleta?.id && (
            <button type="button" class="respira-boton aprender-boton" onClick={aprender} title="Apuntes: algo que aprender mientras descansas. Se cierra solo cuando toca la siguiente serie">
              <Icono n="biblioteca" />Aprender
            </button>
          )}
        </div>
      )}
      {/* v0.42: también ±1 minuto, para alargar el descanso por un imprevisto o acortarlo si hay prisa. (tanda del fin de semana,
          accesibilidad) el nombre empieza por lo que se ve («−1 min») y sigue con lo que hace */}
      <div class="ajustes">
        <button onClick={() => ajustar(-60)}>−1 min<span class="sr">: quitar 1 minuto</span></button>
        <button onClick={() => ajustar(-15)}>−15 s<span class="sr">: quitar 15 segundos</span></button>
        <button onClick={() => ajustar(15)}>+15 s<span class="sr">: añadir 15 segundos</span></button>
        <button onClick={() => ajustar(60)}>+1 min<span class="sr">: añadir 1 minuto</span></button>
      </div>
      {pausado && <button type="button" class="btn btn-primario seguir-descanso" onClick={() => { sonarFBE('sigue'); alCambiar(reanudarDescanso(este())); }}><Icono n="play" /> Seguir</button>}
      <button class="saltar" onClick={() => { vibrar('toque'); alCambiar(null); }}>{quedan > 0 ? 'Saltar' : 'Cerrar'}</button>
    </div>
      {apunte && atleta?.id && <Apuntes atletaId={atleta.id} ejercicio={ejercicio} fin={fin} pausa={pausado ? pausa : null} alCerrar={cerrarApunte} />}
      {juego && atleta?.id && <Travesia atletaId={atleta.id} sesion={sesionId} fin={fin} pausa={pausado ? pausa : null} total={total} despues={texto} empuje={empuje} alCerrar={cerrarJuego} />}
      {/* (fuera de la tarjeta: con su latido al sonar, una «fixed» dentro se movería con ella) */}
      {conPildora && fuera && (
        <button ref={pastilla} type="button" data-cristal="descanso" class={`pildora-descanso pst-forma ${quedan <= 0 ? 'fin' : ''}`} data-pst={forma.estado} data-fin={pausado || quedan <= 0 ? undefined : fin} data-total={total} data-sd-diez={quedan > 0 && segundo <= 10 && !pausado ? '' : undefined} onClick={volver} aria-live="off"
          aria-label={quedan > 0 ? 'Descanso en curso, toca para volver' : 'Descanso terminado, toca para volver'}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle class="carril" cx="12" cy="12" r={r2} />
            <circle class="arco" cx="12" cy="12" r={r2} stroke-dasharray={c2} stroke-dashoffset={c2 * (1 - frac)} transform="rotate(-90 12 12)" />
            {forma.estado === 'hecha' && <path class="pst-visto" d="M8.2 12.3l2.6 2.6 5-5.4" />}
          </svg>
          {/* (axe 4.14) lo que enseña se dibuja desde data-t (tacto-a.css): su nombre no cambia mientras cuenta */}
          <span class="num"><span class="pst-valor" data-t={forma.valor} /></span>
          <Icono n="arriba" />
        </button>
      )}
      {/* (tacto 208) la luz del borde, en los últimos 10 segundos; (207) y el cartel, a toda pantalla */}
      <LuzBorde quedan={quedan} total={total} pausado={pausado} fin={fin} />
      {conCartel && <Cartel quedan={quedan} total={total} pausado={pausado} texto={texto} toca={toca} ajustar={ajustar} saltar={() => { vibrar('toque'); alCambiar(null); }} alCerrar={cerrarCartel} />}
    </>
  );
}

// v0.63 (8): «Ahora toca», en el descanso: lo que viene, para leerlo de lejos (cifras grandes y mucho contraste). Es un
// botón: lleva a esa serie y abre el teclado en los kilos
export function AhoraToca({ ahora, alTocar, discoMinimo = undefined }) {
  const a = ahora;
  return (
    // (tanda del fin de semana, accesibilidad) su nombre es lo que se ve, en orden, y «Toca para ir a esa serie» al final;
    // data-texto guarda la frase de siempre (las pruebas la leen)
    <button type="button" class={`ahora-toca ${a.otroEjercicio ? 'otro' : ''}`} onClick={() => alTocar?.(a.id, a.numero)} data-texto={`Ahora toca: ${a.texto}. Toca para ir a esa serie`}>
      <span class="ahora-cab"><span class="ahora-etq">{a.otroEjercicio ? 'Siguiente ejercicio' : 'Ahora toca'}</span>{' '}<span class="ahora-serie">{a.serie}</span></span>{' '}
      {/* (belleza 152) «Siguiente ejercicio», con su miniatura al lado del nombre */}
      <span class={`ahora-nombre${a.imagen && hayImagen(a.imagen) ? ' ahora-con-mini' : ''}`}>{a.imagen && hayImagen(a.imagen) && <Imagen id={a.imagen} clase="miniatura-ej ahora-mini" tamanos="44px" />}<span>{a.etiqueta && <span class="ss-etq">{a.etiqueta}</span>}{a.etiqueta ? ' ' : null}{a.nombre}</span></span>{' '}
      {a.kg != null ? (
        <span class="ahora-carga num">{pesoNum(a.kg, 2)}<small> {etiquetaPeso()}</small>{a.reps != null && <><span class="ahora-por"> × </span>{a.reps}</>}</span>
      ) : a.reps != null && <span class="ahora-carga num">{a.reps}<small> reps</small></span>}
      {(a.esfuerzo || a.anterior) && (
        <span class="ahora-meta">
          {a.esfuerzo && <span class="ahora-esfuerzo">{a.esfuerzo}</span>}{a.esfuerzo && a.anterior ? ' ' : null}
          {a.anterior && <span><small>ant.</small> <span class="num">{a.anterior}</span></span>}
        </span>
      )}
      {a.discos && <span class="ahora-discos"><Placas kg={vista(a.kg)} barra={a.barra} discos={discosCon(discoMinimo)} /></span>}
      {a.nota && <span class="ahora-nota"><Icono n={a.notaRecuerda ? 'chincheta' : 'mensaje'} /><span>{a.notaRecuerda ? 'Recuerda: ' : ''}{a.nota}</span></span>}
      <span class="sr">. Toca para ir a esa serie</span>
    </button>
  );
}

// Lo que hace falta para proponer cada serie de un ejercicio (con o sin alternativa)
export function prepararEjercicio(e, actual, ultimas, foco, progresionAuto) {
  const ej = actual || e.ejercicio;
  // Con una alternativa no vale la carga pautada para el original: se parte de lo que hizo con la alternativa
  // (y, pautado serie a serie, sin los kilos de cada serie: eran para el original)
  const prescripcion = actual ? { ...e, carga_sugerida_kg: null, series_detalle: e.series_detalle ? e.series_detalle.map(({ kg, ...resto }) => resto) : e.series_detalle } : e;
  // Pautado serie a serie: cada serie trae lo suyo del coach (sin sugerencia de la app, que es para series iguales)
  const detalle = tieneDetalle(prescripcion);
  const sugerencia = progresionAuto && !detalle ? sugerenciaProgresion(prescripcion, ultimas?.series, { nombre: ej.nombre, foco, pautaAnterior: ultimas?.pauta }) : null;
  const barra = !!claseDeBarra(ej.nombre);
  const top = esTopBackoff(prescripcion);
  const deLaTop = propuestaSerie(prescripcion, ultimas?.series, 1, { sugerencia, pautaAnterior: ultimas?.pauta });
  // v0.112: con las libras puestas, lo que propone la app (no lo que ya hizo hoy) se redondea a lo que se carga en libras
  // (80 kg → 175 lb); en kilos, igual
  const propuesta = (k, hechas = {}) => {
    const p = propuestaKg(k, hechas);
    if (!enLibras()) return p;
    return p && p.kg != null && !(hechas[k - 1] && Number(hechas[k - 1].kg) === Number(p.kg)) ? { ...p, kg: redondearCarga(Number(p.kg)) } : p;
  };
  const propuestaKg = (k, hechas = {}) => {
    // Top + back-off: la back-off sale de lo que hizo de verdad en la top (o de lo propuesto, si aún no la ha hecho)
    const bo = top ? propuestaBackoff(prescripcion, k, hechas, deLaTop, ej.nombre) : null;
    if (bo) return bo;
    const previa = hechas[k - 1];
    const o = objetivoSerie(prescripcion, k);
    if (o) {
      // Lo de esa serie; lo que el coach no puso, como siempre (la anterior de hoy o su última vez)
      const base = previa ? { kg: previa.kg, reps: previa.reps } : propuestaSerie(prescripcion, ultimas?.series, k, { pautaAnterior: ultimas?.pauta });
      // (ajuste en vivo) sin kilos del coach en esa serie, con su RPE objetivo: según cómo fue la anterior
      const obj = { rpe: o.rpe ?? prescripcion.rpe_objetivo, rir: prescripcion.rir_objetivo };
      const a1 = PRIMERA && k === 2 && previa && o.kg == null ? ajustePrimeraSerie({ primera: previa, objetivo: obj, reps: o.reps ?? previa.reps, nombre: ej.nombre }) : null;
      const aj = (a1 && (a1.sentido === 'bajar' || progresionAuto) ? a1 : null)
        || (previa && o.kg == null && !(PRIMERA && k === 2) ? ajusteEnVivo({ previa, objetivo: obj, reps: o.reps ?? previa.reps, nombre: ej.nombre, subir: !!progresionAuto }) : null)
        // (capítulo de carga) lo que el ajuste de siempre no resuelve: series largas, quedarse corto y más de 30
        || (previa && (o.kg == null || SUYO) ? ajusteCarga({ previa, objetivo: obj, reps: o.reps ?? previa.reps, minimo: o.reps ?? prescripcion.reps_min, nombre: ej.nombre, kgFijado: o.kg != null, kgFijadoCoach: false, subir: !!progresionAuto, porTiempo: !!ej.por_tiempo }) : null);
      return { kg: aj ? aj.kg : o.kg ?? base.kg, reps: o.reps ?? base.reps, rpe: o.rpe ?? null, objetivo: o, ...(aj ? { ajuste: aj } : {}) };
    }
    if (previa) {
      // (ajuste en vivo) a RPE o RIR y sin carga pautada: si la anterior se fue del esfuerzo, la carga se corrige
      const reps = repsSiguiente(previa.reps, prescripcion);
      const obj = { rpe: prescripcion.rpe_objetivo, rir: prescripcion.rir_objetivo };
      const a1 = PRIMERA && k === 2 ? ajustePrimeraSerie({ primera: previa, objetivo: obj, reps, nombre: ej.nombre }) : null;
      const aj = (a1 && (a1.sentido === 'bajar' || progresionAuto) ? a1 : null)
        || (PRIMERA && k === 2 ? null : ajusteEnVivo({ previa, objetivo: obj, reps, nombre: ej.nombre, kgFijado: prescripcion.carga_sugerida_kg != null, subir: !!progresionAuto }))
        || ajusteCarga({ previa, objetivo: obj, reps, minimo: prescripcion.reps_min, nombre: ej.nombre, kgFijado: prescripcion.carga_sugerida_kg != null, kgFijadoCoach: prescripcion.carga_sugerida_kg != null && !SUYO, subir: !!progresionAuto, porTiempo: !!ej.por_tiempo });
      return aj ? { kg: aj.kg, reps: aj.reps ?? reps, ajuste: aj } : { kg: previa.kg, reps: previa.reps };
    }
    return propuestaSerie(prescripcion, ultimas?.series, k, { sugerencia, pautaAnterior: ultimas?.pauta });
  };
  return {
    ej, prescripcion, sugerencia, barra, top, detalle,
    conAproximacion: esBarra(ej.nombre) || (ej.tipo || []).includes('basico'),
    // Para la aproximación: la serie más pesada que le toca
    kgTrabajo: detalle && prescripcion.series_detalle.some((x) => x.kg != null) ? Math.max(...prescripcion.series_detalle.map((x) => x.kg ?? 0)) : deLaTop.kg,
    propuesta,
  };
}

// Nota fijada del atleta para un ejercicio («sillín en el 4»): se ve cada vez que lo hace.
// editando / alEditar los lleva quien la usa (para abrirla desde un botón «Nota»).
export function NotaFijada({ nota, alGuardar, editando, alEditar }) {
  const [texto, setTexto] = useState(nota?.texto || '');
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => { if (!editando) setTexto(nota?.texto || ''); }, [nota?.texto, editando]);
  if (!editando) {
    return nota ? (
      <button type="button" class="nota-fijada" onClick={() => alEditar(true)} aria-label={`Tu nota: ${nota.texto}. Tocar para cambiarla`}>
        <Icono n="chincheta" /><span>{nota.texto}</span>
      </button>
    ) : null;
  }
  const guardar = async (t) => {
    setOcupado(true);
    try { await alGuardar(t); alEditar(false); } catch { /* el aviso lo da quien guarda */ } finally { setOcupado(false); }
  };
  return (
    <div class="nota-fijada-editar">
      <textarea class="area" rows="2" maxLength={500} value={texto} autoFocus aria-label="Tu nota para este ejercicio"
        placeholder="Ajustes de la máquina, agarre, lo que quieras recordar cada vez" onInput={(e) => setTexto(e.currentTarget.value)} />
      <div class="fila-envolver">
        <button type="button" class="btn btn-peq btn-primario" disabled={ocupado} onClick={() => guardar(texto)}>Guardar nota</button>
        <button type="button" class="btn btn-peq" onClick={() => alEditar(false)}>Cancelar</button>
        {nota && <button type="button" class="btn btn-peq btn-peligro" disabled={ocupado} onClick={() => guardar('')}>Quitar</button>}
      </div>
    </div>
  );
}
