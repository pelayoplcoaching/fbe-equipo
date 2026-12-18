// (9/12/2026) Las fotos de la casa, en la pantalla: su lista llega aparte (datos/lista-fotos-casa.js) la primera vez que
// hace falta y se queda para toda la sesion. Hasta que llega, cada receta enseña lo que tenia; si no llega (sin conexion),
// tambien. useFotoCasa(nombre) devuelve el id de la imagen de esa receta (para <Imagen>) o null.
import { useEffect, useState } from 'preact/hooks';
import { anadirImagenes } from '../logica/imagenes.js';
import { idFotoCasa } from '../logica/fotos-casa.js';

let nombres = null;
let cargando = null;
const oyentes = new Set();
const avisar = () => { for (const fn of [...oyentes]) fn(); };

export function cargarFotosCasa() {
  cargando ||= import('../datos/lista-fotos-casa.js')
    .then((m) => { anadirImagenes(m.LISTA); nombres = m.NOMBRES || {}; })
    // sin la lista (sin conexion y sin haberla guardado): se sigue con las fotos de siempre, y se reintenta al volver a abrir
    .catch(() => { nombres = {}; setTimeout(() => { cargando = null; }, 30000); })
    .then(() => { avisar(); return true; });
  return cargando;
}
// ¿Ya se sabe que foto de la casa lleva cada receta? (mientras no, quien pide otra foto por la red puede esperar)
export const fotosCasaListas = () => nombres != null;

export function useFotoCasa(nombre) {
  const [, pinta] = useState(0);
  useEffect(() => {
    if (nombres) return undefined;
    const fn = () => pinta((x) => x + 1);
    oyentes.add(fn);
    cargarFotosCasa();
    return () => { oyentes.delete(fn); };
  }, []);
  return idFotoCasa(nombres, nombre);
}
// (1.0.7, foto del plato en el widget) Lo mismo fuera de un componente, una vez cargada la lista (cargarFotosCasa)
export const fotoCasaDe = (nombre) => idFotoCasa(nombres, nombre);
// (para las pruebas) empezar de cero
export function olvidarFotosCasa() { nombres = null; cargando = null; oyentes.clear(); }
