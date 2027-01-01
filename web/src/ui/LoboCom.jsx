// (1/1/2027) Los lobos de la comunidad: el de siempre, solo o con su manada, en las hojas que eran un formulario seco (las
// gracias, los retos, los duelos, los compromisos…), en los apartados de Equipo y en la cápsula del tiempo. Su lista
// (datos/imagenes-comunidad.json) viaja con la pantalla Equipo, no con el arranque. Salen de scripts/lobos-cuestionario.py
// (`comunidad`). Son adorno: `alternativa` es lo que había antes, para quien va sin imágenes. Estilos: comunidad-1219.css.
import { Imagen } from './Imagen.jsx';
import { anadirImagenes } from '../logica/imagenes.js';
import LISTA_COMUNIDAD from '../datos/imagenes-comunidad.json';

anadirImagenes(LISTA_COMUNIDAD);

// peq: la de la cabecera de una tarjeta (al lado del título); sin ella, centrada arriba de la hoja o del apartado.
// apartado: va dentro de un plegable de Equipo, así que no se descarga hasta que se abre
export function LoboCom({ id, peq = false, apartado = false, alternativa = null }) {
  return <Imagen id={`com-${id}`} clase={peq ? 'lobo-com lobo-com-peq' : 'lobo-com'} tamanos={peq ? '80px' : '180px'} inmediata={!apartado} alternativa={alternativa} />;
}
