// (3/12/2026) Las 46 imágenes de «Entrenar con cabeza» (datos/imagenes-conceptos.json): las añade quien las enseña (Aprende,
// para sus tarjetas, y las fichas), no el arranque
import LISTA from '../datos/imagenes-conceptos.json';
import { anadirImagenes } from '../logica/imagenes.js';

anadirImagenes(LISTA);
