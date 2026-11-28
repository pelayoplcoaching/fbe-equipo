// (belleza 501-550, tanda J; v0.298) Piezas pequeñas de la sesión: van con su trozo (las usa Sesion.jsx). Estilos en
// web/src/serie.css (clases sj-).
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Icono, Capa, useAtraparFoco } from '../comunes.jsx';
import { mmss } from '../../logica/calculos.js';
import { useAhora } from './sesion-audio.js';
import { soloBotones } from '../ajustes.js';
import { vibrar } from '../hapticos.js';

// (526) Pasarse del descanso, con calma: cuando el descanso acaba solo y la serie sigue sin hacerse, una pastilla discreta
// (en tinta suave, sin rojos) cuenta lo que llevas de más. Es un indicador de estado: cambia una vez por segundo. Al
// tocarla lleva a la serie que toca; se va al marcarla, y sola a los quince minutos.
export const PASADO_DESDE_S = 6;      // (los primeros segundos aún está el «¡Vamos!» del reloj)
export const PASADO_HASTA_S = 15 * 60;
export function PasadoDescanso({ desde, alTocar }) {
  const ahora = useAhora(1000);
  const s = Math.floor((ahora - desde) / 1000);
  if (!(s >= PASADO_DESDE_S) || s > PASADO_HASTA_S) return null;
  return (
    <button type="button" class="sj-pasado" onClick={alTocar} aria-label="Descanso terminado, toca para volver">
      <Icono n="reloj" /><span class="num">+{mmss(s)}</span>
    </button>
  );
}

// (531) «A lo que toca»: si la serie que toca se ha quedado fuera de la vista (te has ido arriba o abajo), una pastilla
// te devuelve a ella de un toque. dondeEsta(selector, ...de qué depende): null si se ve; 'arriba' o 'abajo' si no.
// Con IntersectionObserver, sin escuchar el desplazamiento. Si la fila no está en la página (su ejercicio está plegado),
// se mira la tarjeta del ejercicio.
export function useDondeEsta(selectores, deps = []) {
  const [donde, setDonde] = useState(null);
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || typeof document === 'undefined') return undefined;
    let io = null, raf = 0;
    const mirar = () => {
      const el = selectores.map((q) => (q ? document.querySelector(q) : null)).find(Boolean);
      if (!el) { setDonde(null); return; }
      // (la cabecera de la sesión va pegada arriba: lo que queda debajo de ella no se ve)
      io = new IntersectionObserver(([e]) => setDonde(e.isIntersecting ? null : e.boundingClientRect.top < 80 ? 'arriba' : 'abajo'), { rootMargin: '-72px 0px -24px 0px', threshold: 0 });
      io.observe(el);
    };
    raf = requestAnimationFrame(() => { raf = requestAnimationFrame(mirar); });
    return () => { cancelAnimationFrame(raf); io?.disconnect(); };
  }, deps);
  return donde;
}
// seId, numero: la serie que toca; clave: lo que, al cambiar, obliga a volver a buscarla (se abre o se pliega una tarjeta)
export function ALoQueToca({ seId, numero, clave = '', alTocar }) {
  const donde = useDondeEsta([`[data-se="${seId}"] .serie[data-n="${numero}"]`, `[data-se="${seId}"]`], [seId, numero, clave]);
  if (!donde) return null;
  return (
    <button type="button" class="sj-toca" onClick={alTocar}>
      <Icono n={donde === 'arriba' ? 'arriba' : 'abajo'} /><span>A lo que toca</span>
    </button>
  );
}

// (537) Bloquear la pantalla de la sesión: se mantiene pulsado el reloj de arriba y la pantalla deja de responder (para
// llevar el móvil en la mano o en el bolsillo entre series sin marcar nada sin querer). Todo sigue a la vista y andando:
// el reloj, el descanso y sus avisos. Se desbloquea deslizando el pomo de abajo; con el teclado, con el lector de pantalla
// y con «Solo botones», con su botón (y Escape, y «atrás»).
// useMantener: el gesto de mantener pulsado, con su botón: un clic sin puntero (teclado, lector) o con «Solo botones» lo
// hace al momento; un toque corto llama a alToque (la pista).
export const BLOQUEAR_MS = 600;
export function useMantener(alCumplir, { ms = BLOQUEAR_MS, alToque = null } = {}) {
  const [llena, setLlena] = useState(false);
  const t = useRef(null), hecho = useRef(0);
  useEffect(() => () => clearTimeout(t.current), []);
  const baja = (e) => {
    if (e.button > 0 || soloBotones()) return;
    clearTimeout(t.current);
    setLlena(true);
    t.current = setTimeout(() => { hecho.current = Date.now(); setLlena(false); alCumplir(); }, ms);
  };
  const sube = () => { clearTimeout(t.current); setLlena(false); };
  // (el clic que llega al soltar tras cumplirse no cuenta)
  const clic = (e) => {
    if (Date.now() - hecho.current < 800) return;
    if (soloBotones() || (e?.detail || 0) === 0) alCumplir(); else alToque?.();
  };
  return { llena, gesto: { onPointerDown: baja, onPointerUp: sube, onPointerLeave: sube, onPointerCancel: sube, onClick: clic, onContextMenu: (e) => e.preventDefault() } };
}

// cuánto hay que llevar el pomo (de 0 a 1) para que se desbloquee al soltar
export const DESLIZA_HASTA = 0.86;
const TECLAS_QUIETAS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End'];
export function BloqueoPantalla({ alDesbloquear }) {
  return <Capa><BloqueoDentro alDesbloquear={alDesbloquear} /></Capa>;
}
function BloqueoDentro({ alDesbloquear }) {
  const caja = useRef(null), via = useRef(null), pomo = useRef(null), arr = useRef(null), hecho = useRef(0);
  const [pista, setPista] = useState(0);
  const botones = soloBotones();
  useAtraparFoco(caja);
  const salir = useRef(alDesbloquear);
  salir.current = alDesbloquear;
  useLayoutEffect(() => {
    const previo = document.activeElement;
    const el = caja.current;
    pomo.current?.focus({ preventScroll: true });
    const tecla = (e) => {
      // (solo la ventana de encima)
      const modales = document.querySelectorAll('[aria-modal="true"]');
      if (modales.length && modales[modales.length - 1] !== el) return;
      if (e.key === 'Escape') { e.preventDefault(); salir.current?.(); return; }
      // (nada de lo de debajo se mueve: ni con las flechas ni con el espacio)
      if (TECLAS_QUIETAS.includes(e.key) || (e.key === ' ' && e.target?.tagName !== 'BUTTON')) e.preventDefault();
    };
    const quieta = (e) => e.preventDefault();
    document.addEventListener('keydown', tecla);
    el?.addEventListener('wheel', quieta, { passive: false });
    el?.addEventListener('touchmove', quieta, { passive: false });
    return () => {
      document.removeEventListener('keydown', tecla);
      el?.removeEventListener('wheel', quieta);
      el?.removeEventListener('touchmove', quieta);
      previo?.focus?.({ preventScroll: true });
    };
  }, []);
  const poner = (d, max) => {
    const v = via.current;
    if (!v) return;
    v.style.setProperty('--sj-x', `${Math.round(d)}px`);
    v.style.setProperty('--sj-p', max > 0 ? (d / max).toFixed(3) : '0');
  };
  const baja = (e) => {
    if (e.button > 0 || botones || !via.current || !pomo.current) return;
    const max = Math.max(1, via.current.clientWidth - pomo.current.offsetWidth - 2 * pomo.current.offsetLeft);
    arr.current = { x: e.clientX, id: e.pointerId, max, d: 0 };
    try { pomo.current.setPointerCapture(e.pointerId); } catch { /* */ }
    via.current.dataset.arrastra = '';
  };
  const mueve = (e) => {
    const a = arr.current;
    if (!a || e.pointerId !== a.id) return;
    a.d = Math.max(0, Math.min(a.max, e.clientX - a.x));
    poner(a.d, a.max);
  };
  const sube = (e) => {
    const a = arr.current;
    if (!a || (e.pointerId != null && e.pointerId !== a.id)) return;
    arr.current = null;
    if (via.current) delete via.current.dataset.arrastra;
    if (a.d >= a.max * DESLIZA_HASTA) { hecho.current = Date.now(); vibrar('hecho'); salir.current?.(); return; }
    // (un toque sin arrastrar: el pomo da un saltito hacia donde hay que llevarlo)
    if (a.d < 6) { hecho.current = Date.now(); setPista((n) => n + 1); }
    poner(0, a.max);
  };
  // con el teclado, con el lector de pantalla o con «Solo botones»: el botón desbloquea
  const clic = (e) => {
    if (Date.now() - hecho.current < 500) return;
    if (botones || (e?.detail || 0) === 0) { vibrar('hecho'); salir.current?.(); }
  };
  return (
    <div class="sj-bloqueo" ref={caja} role="dialog" aria-modal="true" aria-label="Pantalla bloqueada" data-sin-deslizar>
      <div class="sj-bloqueo-caja">
        <p class="sj-bloqueo-t"><Icono n="candado" /><span>Pantalla bloqueada</span></p>
        {botones ? (
          <button type="button" class="btn sj-desbloquear" ref={pomo} onClick={clic}>Desbloquear</button>
        ) : (
          <div class="sj-via" ref={via}>
            <span class="sj-via-t">desliza para desbloquear</span>
            <button type="button" class={`sj-pomo${pista ? ' sj-pomo-pista' : ''}`} key={pista} ref={pomo} aria-label="Desbloquear"
              onPointerDown={baja} onPointerMove={mueve} onPointerUp={sube} onPointerCancel={sube} onClick={clic} onContextMenu={(e) => e.preventDefault()}>
              <Icono n="derecha" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// (518) Los ejercicios por tiempo (una plancha de 40 s): bajo la serie que toca, un botón con su aro. Al tocarlo cuenta hacia
// arriba y el aro se llena hasta los segundos pautados, con un toque cada diez segundos y dos al llegar (en el iPhone, sin
// esos toques: Safari solo deja dar uno dentro de un toque del dedo). Al tocarlo otra vez se para y los segundos quedan
// escritos en la serie; no la marca: el ✓ sigue siendo tuyo. Es un indicador de estado: avanza una vez por segundo.
export const TIEMPO_CADA_S = 10;
export function CuentaTiempo({ objetivo = null, alParar }) {
  const [desde, setDesde] = useState(null);
  const [s, setS] = useState(0);
  const meta = Number(objetivo) > 0 ? Math.round(Number(objetivo)) : null;
  useEffect(() => {
    if (!desde) return undefined;
    let ultimo = 0;
    const i = setInterval(() => {
      const n = Math.max(0, Math.floor((Date.now() - desde) / 1000));
      if (n === ultimo) return;
      ultimo = n;
      setS(n);
      if (meta && n === meta) vibrar('cierre');
      else if (n % TIEMPO_CADA_S === 0) vibrar('toque');
    }, 200);
    return () => clearInterval(i);
  }, [desde, meta]);
  const tocar = () => {
    if (!desde) { setS(0); vibrar('toque'); setDesde(Date.now()); return; }
    const seg = Math.max(1, Math.round((Date.now() - desde) / 1000));
    setDesde(null);
    setS(seg);   // (lo mismo que queda escrito en la serie)
    vibrar('hecho');
    alParar?.(seg);
  };
  const frac = meta ? Math.min(1, s / meta) : 0;
  return (
    <div class="sj-tiempo">
      <button type="button" class={`sj-tiempo-b${desde ? ' sj-tiempo-corre' : ''}${desde && meta && s >= meta ? ' sj-tiempo-llega' : ''}`} style={{ '--sj-t': frac.toFixed(3) }} onClick={tocar}
        aria-pressed={desde ? 'true' : 'false'} aria-label={desde ? `Parar: ${s} segundos` : 'Contar los segundos'}>
        <span class="sj-tiempo-aro" aria-hidden="true"><Icono n={desde ? 'parar' : 'play'} /></span>
        <span class="num sj-tiempo-n" aria-hidden="true">{mmss(s)}{meta ? <small> / {mmss(meta)}</small> : null}</span>
      </button>
    </div>
  );
}

// (534) Mantener pulsado «RIR 2» o «RPE 8» en la pauta del ejercicio lo explica en una línea, con la frase de «Preguntas
// frecuentes» (datos/faq.js, que se pide entonces: no viaja con la sesión). El toque corto sigue siendo del ejercicio (lo
// abre o lo pliega); si el dedo se va a desplazar la página, no pasa nada. «Te sobran 2» (FBE Esencial) tiene su ayuda
// propia y no entra aquí.
export const EXPLICA_MS = 500;
export const queEsfuerzo = (texto) => (/^RIR\b/.test(texto || '') ? 'El RIR' : /^RPE\b/.test(texto || '') ? 'El RPE' : null);
export function fraseDe(respuesta, que) {
  const f = String(respuesta || '').split('. ').find((x) => x.startsWith(`${que} `));
  return f ? `${f.replace(/\.$/, '')}.` : null;
}
export async function fraseEsfuerzo(texto) {
  const que = queEsfuerzo(texto);
  if (!que) return null;
  const { FAQ } = await import('../../datos/faq.js');
  return fraseDe(FAQ.find(([q]) => q.includes('RPE y el RIR'))?.[1], que);
}
export function useExplicaEsfuerzo(texto, avisar) {
  const t = useRef(null), hecho = useRef(false);
  useEffect(() => () => clearTimeout(t.current), []);
  if (!queEsfuerzo(texto)) return {};
  const suelta = () => clearTimeout(t.current);
  return {
    'data-sj-explica': '',
    onPointerDown: (e) => {
      if (e.button > 0) return;
      hecho.current = false;
      clearTimeout(t.current);
      t.current = setTimeout(() => { hecho.current = true; vibrar('elegir'); fraseEsfuerzo(texto).then((f) => f && avisar(f)).catch(() => { /* sin la frase: nada */ }); }, EXPLICA_MS);
    },
    onPointerUp: suelta, onPointerLeave: suelta, onPointerCancel: suelta,
    // (el clic que llega al soltar tras explicarlo no pliega el ejercicio)
    onClick: (e) => { if (hecho.current) { hecho.current = false; e.stopPropagation(); e.preventDefault(); } },
    onContextMenu: (e) => e.preventDefault(),
  };
}
