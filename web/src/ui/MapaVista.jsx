// (23/12/2026, «Tu cuerpo en 3D», segundo paso) El mapa muscular con su «Plano | 3D» debajo, para ponerlo donde antes iba
// <MapaMuscular> a secas: el resumen de la sesión y el informe del bloque. Recibe lo mismo que el mapa plano (a la figura le
// llegan las series, la etiqueta y, si se da, la función de nivel: es lo que usan esos dos sitios). La elección es una
// sola para todos los mapas y se queda en el dispositivo (`fbe-mapa-3d`, la misma que en Progreso): quien eligió «3D» en uno ve
// los demás ya en 3D. De serie, el plano. La figura (ui/Cuerpo3D.jsx) va en su propio trozo: mientras llega, se ve el plano;
// si este móvil no puede pintarla, vuelve el plano y se dice.
// «Tu semana» no lo lleva a propósito: es una historia que se pasa con toques y deslizando, y una figura que se arrastra
// pelearía con eso.
import { useState } from 'preact/hooks';
import { MapaMuscular } from './MapaMuscular.jsx';
import { Segmentos } from './comunes.jsx';
import { perezoso } from './perezoso.jsx';
import { leerPreferencia, guardarPreferencia } from './preferencias.js';

const Cuerpo3D = perezoso(() => import('./Cuerpo3D.jsx'), 'Cuerpo3D', { mientras: ({ ruta, alFallar, ...plano }) => <MapaMuscular {...plano} /> });
const RUTA_3D = typeof __CUERPO3D__ !== 'undefined' ? __CUERPO3D__ : null;
const puede3D = () => !!RUTA_3D && typeof WebGLRenderingContext !== 'undefined' && typeof DecompressionStream === 'function';

export function MapaVista(props) {
  const [en3d, setEn3d] = useState(() => puede3D() && leerPreferencia('fbe-mapa-3d', false) === true);
  const [fallo, setFallo] = useState(false);
  return (
    <>
      {en3d
        ? <Cuerpo3D ruta={RUTA_3D} {...props} alFallar={() => { setEn3d(false); setFallo(true); }} />
        : <MapaMuscular {...props} />}
      {puede3D() && !fallo && (
        <Segmentos opciones={[['plano', 'Plano'], ['3d', '3D']]} valor={en3d ? '3d' : 'plano'} etiqueta="Cómo ver el mapa" clase="seg-compacto"
          alCambiar={(v) => { if (!v) return; const si = v === '3d'; setEn3d(si); guardarPreferencia('fbe-mapa-3d', si); }} />
      )}
      {fallo && <p class="peq secundario" role="status">No se ha podido cargar la figura en 3D.</p>}
    </>
  );
}
