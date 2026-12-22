// (diseño, tanda 23) La barra del sistema (theme-color, en la app instalada) toma el color de lo que llena la pantalla
// mientras está: el de la fase en los intervalos, la noche con una foto en grande. En la app de iPhone, de ese color sale si la
// hora va en blanco o en negro (app-arranque.js). Devuelve con qué volver: al color de lo de debajo, si también tenía el suyo, o
// al del tema de siempre (lo calcula ajustes.js). La de la portada de arranque (#tc-portada) no se toca.
import { useLayoutEffect } from 'preact/hooks';
import { tenirBarraDe } from './ajustes.js';

const NOCHE = '#1E1548';
const pila = [];
const pintar = () => tenirBarraDe(pila.at(-1)?.color);
export function tenirBarra(color) {
  if (typeof document === 'undefined' || !color) return () => {};
  const yo = { color };
  pila.push(yo); pintar();
  return () => { const i = pila.indexOf(yo); if (i >= 0) { pila.splice(i, 1); pintar(); } };
}
// (21/12/2026, visto en el simulador) Lo que es de noche aunque la app vaya en claro (la bienvenida del día, la portada de la
// sesión, la racha, una foto en grande, la cámara): la hora y la batería salían en negro sobre morado oscuro
export function useBarraDeNoche(activa = true) { useLayoutEffect(() => (activa ? tenirBarra(NOCHE) : undefined), [activa]); }
