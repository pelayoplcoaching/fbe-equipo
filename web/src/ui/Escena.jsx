// (1/1/2027) Una escena arriba de una hoja que solo tenía texto o campos (las aproximaciones, apuntar una marca, la tarde de
// táper, el aviso de ausencia…) o al terminar algo guiado. Su lista es la de datos/imagenes-trozos.json: si ya la ha traído otra
// pantalla, sale a la primera; si no, se pide aquí, aparte, para que ninguna hoja pese más por esto. `alternativa` es lo que
// había antes (el sello de «hecho», por ejemplo): se queda mientras llega, sin imágenes o si no carga.
import { useEffect, useState } from 'preact/hooks';
import { Imagen, hayImagen } from './Imagen.jsx';
import { anadirImagenes } from '../logica/imagenes.js';

let pedida = null;
const pedir = () => { pedida ||= import('../datos/imagenes-trozos.json').then((m) => { anadirImagenes(m.default); }).catch(() => { pedida = null; }); return pedida; };

export function Escena({ id, clase = '', alternativa = null }) {
  const [, otra] = useState(0);
  const falta = !hayImagen(id);
  useEffect(() => {
    if (!falta) return undefined;
    let vivo = true;
    pedir().then(() => { if (vivo) otra((n) => n + 1); });
    return () => { vivo = false; };
  }, [id, falta]);
  return <Imagen id={id} clase={`franja-ilu franja-hoja franja-escena ${clase}`.trim()} tamanos="(min-width: 640px) 560px, 92vw" inmediata alternativa={alternativa} />;
}
