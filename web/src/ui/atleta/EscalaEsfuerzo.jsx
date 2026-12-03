// (3/12/2026, capítulo de esfuerzo) «La escala del esfuerzo»: la ayuda del teclado del esfuerzo de una serie (el «?» de su
// cabecera). La escala entera, los medios puntos y la pista de la velocidad, con su imagen. Las dos apps.
import { Hoja } from '../comunes.jsx';
import { Imagen, hayImagen } from '../Imagen.jsx';
import '../conceptos-imagenes.js';
import { TITULO_ESCALA, IMAGEN_ESCALA, ESCALA, ESCALA_MEDIOS, ESCALA_PISTA, LINEA_ULTIMA_CUESTA } from '../../logica/esfuerzo.js';

export function HojaEscala({ alCerrar }) {
  return (
    <Hoja titulo={TITULO_ESCALA} alCerrar={alCerrar}>
      <div class="pila concepto">
        {hayImagen(IMAGEN_ESCALA) && <Imagen id={IMAGEN_ESCALA} clase="franja-ilu concepto-ilu" tamanos="(min-width: 720px) 640px, 100vw" />}
        <ul class="pila-xs">{ESCALA.map(([r, t]) => <li key={r}><strong class="num">{r}</strong>: {t.charAt(0).toLowerCase() + t.slice(1)}</li>)}</ul>
        <p>{ESCALA_MEDIOS}</p>
        <p>{ESCALA_PISTA}</p>
        <p class="peq secundario">{LINEA_ULTIMA_CUESTA}</p>
      </div>
    </Hoja>
  );
}
