// (belleza 501-550, tanda J; v0.298) Piezas pequeñas de la sesión: van con su trozo (las usa Sesion.jsx). Estilos en
// web/src/serie.css (clases sj-).
import { useEffect, useState } from 'preact/hooks';
import { Icono } from '../comunes.jsx';
import { mmss } from '../../logica/calculos.js';
import { useAhora } from './sesion-audio.js';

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
