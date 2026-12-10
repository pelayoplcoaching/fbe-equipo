// (3/12/2026, capítulo de esfuerzo) «La escala del esfuerzo»: la ayuda del teclado del esfuerzo de una serie (el «?» de su
// cabecera). La escala entera, los medios puntos y la pista de la velocidad, con su imagen. Las dos apps.
import { Hoja, Icono } from '../comunes.jsx';
import { Imagen, hayImagen } from '../Imagen.jsx';
import '../conceptos-imagenes.js';
import { TITULO_ESCALA, IMAGEN_ESCALA, ESCALA, ESCALA_MEDIOS, ESCALA_PISTA, LINEA_ULTIMA_CUESTA } from '../../logica/esfuerzo.js';
// (5/12/2026, belleza 6) el color de un esfuerzo, en el propio elemento: --esf con su paso de la escala (de 6 a 10). Va aquí
// y no en un módulo compartido (partía el código en otro trozo); sin plantilla de texto, que el reparto de estilos lee como
// el principio de una clase
const estiloEsf = (n) => { const r = Math.floor(Number(n)); return n == null || n === '' || !(r >= 5) ? undefined : { '--esf': 'var(--esf-' + Math.min(10, Math.max(6, r)) + ')' }; };

export function HojaEscala({ alCerrar }) {
  return (
    <Hoja titulo={TITULO_ESCALA} alCerrar={alCerrar}>
      <div class="pila concepto">
        {hayImagen(IMAGEN_ESCALA) && <Imagen id={IMAGEN_ESCALA} clase="franja-ilu concepto-ilu" tamanos="(min-width: 720px) 640px, 100vw" />}
        {/* (5/12/2026, belleza 6.1 y 6.2) los cuatro peldaños como una escala de color, con los medios puntos entre ellos */}
        <ul class="pila-xs fb6-escala">{ESCALA.map(([r, t]) => <li key={r} data-esf={r} style={estiloEsf(r)}><span class="fb6-barra-p" aria-hidden="true" /><span><strong class="num">{r}</strong>: {t.charAt(0).toLowerCase() + t.slice(1)}</span></li>)}</ul>
        <p class="fb6-medios">{ESCALA_MEDIOS}</p>
        {/* (6.3) la pista de la velocidad, en su tarjeta con el rayo */}
        <p class="fb6-pista"><Icono n="rayo" /><span>{ESCALA_PISTA}</span></p>
        <p class="peq secundario">{LINEA_ULTIMA_CUESTA}</p>
      </div>
    </Hoja>
  );
}
