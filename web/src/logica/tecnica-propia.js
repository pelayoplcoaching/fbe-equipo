// (1.0.5, punto 7) «Tu técnica, revisada por ti», en FBE Esencial: quien va por su cuenta no tiene coach que vea su vídeo.
// Al grabarse (en «Grábate y compáralo»), lo ve junto al vídeo del ejercicio, con los errores típicos de su ficha para
// comprobarlos uno mismo, y puede guardarlo en el móvil para compararlo con el de dentro de unas semanas. Los vídeos
// nunca se suben (ui/tecnica-local.js los guarda en el propio móvil). Lógica pura, probada en test/tecnica-propia.test.mjs.
import { erroresDeFicha } from './guias.js';

const DIA = 864e5;
const d10 = (x) => String(x || '').slice(0, 10);
const entre = (a, b) => Math.round((Date.parse(`${d10(b)}T12:00:00Z`) - Date.parse(`${d10(a)}T12:00:00Z`)) / DIA);

// Cuántos se guardan: por ejercicio, el primero (su punto de partida) y los dos últimos; en total, 24 (unos minutos de vídeo
// cada uno: más llenaría el móvil)
export const TECNICA_PROPIA = { porEjercicio: 3, total: 24, comparar: 56, minimo: 28, puntos: 4 };

// Lo que mirar en su vídeo: los títulos de los errores típicos de la ficha del ejercicio (como mucho cuatro)
export function puntosDeFicha(ficha, n = TECNICA_PROPIA.puntos) {
  if (!ficha) return [];
  try { return erroresDeFicha(ficha).map((e) => e.titulo).filter(Boolean).slice(0, n); } catch { return []; }
}

// Qué borrar al guardar uno nuevo. lista: [{ id, ej, fecha }] (todos los del móvil) → [ids]
export function quePodar(lista = [], { porEjercicio = TECNICA_PROPIA.porEjercicio, total = TECNICA_PROPIA.total } = {}) {
  const xs = [...(Array.isArray(lista) ? lista : [])].filter((x) => x?.id).sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
  const fuera = new Set();
  const primeros = new Set();
  const porEj = new Map();
  for (const x of xs) { if (!porEj.has(x.ej)) { porEj.set(x.ej, []); primeros.add(x.id); } porEj.get(x.ej).push(x); }
  // por ejercicio: el primero y los últimos (porEjercicio - 1)
  for (const l of porEj.values()) if (l.length > porEjercicio) for (const x of l.slice(1, l.length - (porEjercicio - 1))) fuera.add(x.id);
  // en total: fuera los más antiguos que no son el primero de su ejercicio; si aún sobran, también primeros (los más antiguos)
  let quedan = xs.filter((x) => !fuera.has(x.id));
  for (const x of quedan.filter((y) => !primeros.has(y.id))) { if (quedan.length <= total) break; fuera.add(x.id); quedan = quedan.filter((y) => y.id !== x.id); }
  for (const x of [...quedan]) { if (quedan.length <= total) break; fuera.add(x.id); quedan = quedan.filter((y) => y.id !== x.id); }
  return [...fuera];
}

// Con cuál comparar: de los suyos de ese ejercicio (sin el de hoy), el más cercano a hace ocho semanas de entre los que
// tienen al menos cuatro; si no hay, el más antiguo. lista: [{ id, fecha }] → el elegido | null
export function conQueComparar(lista = [], hoy, { sin = null } = {}) {
  const xs = (Array.isArray(lista) ? lista : []).filter((x) => x?.id && x.id !== sin && d10(x.fecha) < d10(hoy));
  if (!xs.length) return null;
  const viejos = xs.filter((x) => entre(x.fecha, hoy) >= TECNICA_PROPIA.minimo);
  if (viejos.length) return [...viejos].sort((a, b) => Math.abs(entre(a.fecha, hoy) - TECNICA_PROPIA.comparar) - Math.abs(entre(b.fecha, hoy) - TECNICA_PROPIA.comparar))[0];
  return [...xs].sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)))[0];
}
