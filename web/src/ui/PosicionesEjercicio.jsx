// Las dos posiciones de un ejercicio, una encima de la otra: se cambia con «Inicio» y «Final» (o tocando el dibujo) y el resto no se
// mueve. Va con la ficha del ejercicio (en grande y arriba de «Técnica»). Las dos se bajan juntas, para que el cambio sea al momento.
import { useState } from 'preact/hooks';
import { Segmentos } from './comunes.jsx';
import { Imagen, hayImagen } from './Imagen.jsx';
import { anadirImagenes } from '../logica/imagenes.js';
import { posicionesDe } from '../logica/posiciones.js';
import LISTA from '../datos/imagenes-posiciones.json';
anadirImagenes(LISTA);

export const dosPosiciones = (id) => { const p = posicionesDe(id, LISTA); return p && hayImagen(p.inicio) && hayImagen(p.final) ? p : null; };
const DICHO = { inicio: 'Así empieza la repetición.', final: 'Hasta aquí llega antes de volver.' };

export function PosicionesEjercicio({ id }) {
  const p = dosPosiciones(id);
  const [cual, setCual] = useState('inicio');
  if (!p) return null;
  const otra = cual === 'inicio' ? 'final' : 'inicio';
  return (
    <div class="pos-ej pila-s">
      <button type="button" class="pos-ej-dibujo" onClick={() => setCual(otra)} aria-label={`Ver la posición de ${otra}`}>
        {['inicio', 'final'].map((x) => <span key={x} class={`pos-ej-capa${cual === x ? '' : ' pos-ej-tapada'}`}><Imagen id={p[x]} clase="ficha-ej-grande" tamanos="(min-width: 600px) 512px, 92vw" inmediata /></span>)}
      </button>
      <Segmentos etiqueta="Qué posición" clase="seg-compacto" opciones={[['inicio', 'Inicio'], ['final', 'Final']]} valor={cual} alCambiar={(v) => setCual(v || otra)} />
      <p class="mini secundario" role="status">{DICHO[cual]}</p>
    </div>
  );
}
