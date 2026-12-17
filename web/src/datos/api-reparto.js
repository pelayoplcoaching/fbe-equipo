// (3/12/2026, capítulo de distribución y frecuencia, entrega 1) Lo que hace falta para repartir la semana mirando los
// músculos: qué carga cada sesión con un ejercicio grande. Solo lee. Va en un trozo aparte (se pide desde el plan de la
// semana cuando hace falta, no al abrir la app).
import { musculosDuros, repartirConMusculos, seguidasQueChocan, repartoPautado, resumenReparto, textoRepartoAtleta, lineasCambioDias } from '../logica/reparto.js';

const guardado = new Map();   // «ids de las sesiones» → { duros, reparto }
async function deSesiones(backend, sesiones = []) {
  const fuerza = (sesiones || []).filter((s) => s?.id && (s.tipo || 'fuerza') === 'fuerza');
  const ids = fuerza.map((s) => s.id);
  if (!ids.length) return { duros: {}, texto: null };
  const k = ids.join(',');
  if (guardado.has(k)) return guardado.get(k);
  const filas = await backend.select('sesion_ejercicios', { in: { sesion_id: ids }, cols: 'sesion_id,ejercicio_id,series' });
  const ejs = [...new Set(filas.map((p) => p.ejercicio_id).filter(Boolean))];
  const ejercicios = Object.fromEntries((ejs.length ? await backend.select('ejercicios', { in: { id: ejs }, cols: 'id,nombre,tipo,grupos_musculares' }) : []).map((e) => [e.id, e]));
  const pautas = {};
  for (const p of filas) (pautas[p.sesion_id] ||= []).push(p);
  const duros = Object.fromEntries(ids.map((id) => [id, musculosDuros(pautas[id], ejercicios)]));
  const out = { duros, texto: textoRepartoAtleta(resumenReparto(repartoPautado({ sesiones: fuerza, pautas, ejercicios }))) };
  if (guardado.size > 12) guardado.clear();
  guardado.set(k, out);
  return out;
}

// El plan de la semana, mirando los músculos: la propuesta de «Repartir por mí» y, si ha puesto en días seguidos dos
// sesiones que cargan lo mismo, la línea que se lo dice. texto: «Cada músculo, 2 veces por semana…»
// → { propuesta: { sesionId: día }, aviso: null | { a, b, grupo, texto }, texto }
export async function planConMusculos({ backend }, sesiones = [], semana = null, hoy = undefined) {
  const { duros, texto } = await deSesiones(backend, sesiones);
  return { propuesta: repartirConMusculos(sesiones, semana, hoy, duros), aviso: seguidasQueChocan(sesiones, semana, duros), texto };
}

// El reparto de una rutina del catálogo de FBE Esencial («Cada músculo, 2 veces por semana…»). Su ficha trae los
// ejercicios por nombre: los músculos se buscan en la biblioteca. ficha: { sesiones: [{ orden, nombre, ejercicios: [{ nombre, series }] }] }
// → texto | null
const deFichas = new Map();
export async function repartoDeFicha({ api }, ficha) {
  if (!ficha?.sesiones?.length) return null;
  if (deFichas.has(ficha.nombre)) return deFichas.get(ficha.nombre);
  const nombres = ficha.sesiones.flatMap((s) => (s.ejercicios || []).map((e) => e.nombre));
  const porNombre = Object.fromEntries((await api.ejerciciosPorNombre(nombres)).map((e) => [e.nombre, e]));
  const sesiones = ficha.sesiones.map((s, i) => ({ id: String(s.orden ?? i), nombre: s.nombre || '' }));
  const pautas = {}, ejercicios = {};
  ficha.sesiones.forEach((s, i) => {
    pautas[sesiones[i].id] = (s.ejercicios || []).filter((e) => porNombre[e.nombre]).map((e) => { ejercicios[porNombre[e.nombre].id] = porNombre[e.nombre]; return { ejercicio_id: porNombre[e.nombre].id, series: e.series }; });
  });
  const texto = textoRepartoAtleta(resumenReparto(repartoPautado({ sesiones, pautas, ejercicios })));
  deFichas.set(ficha.nombre, texto);
  return texto;
}

// (4/12/2026, punto 10) Cambiar de días sin empezar de cero: qué cambia, músculo a músculo, al pasar de la rutina que lleva
// (fichaAntes) a otra con otros días (fichaNueva). → [frase] ([] si son los mismos días o falta alguna ficha)
async function repartoDe({ api }, ficha) {
  const nombres = ficha.sesiones.flatMap((s) => (s.ejercicios || []).map((e) => e.nombre));
  const porNombre = Object.fromEntries((await api.ejerciciosPorNombre(nombres)).map((e) => [e.nombre, e]));
  const sesiones = ficha.sesiones.map((s, i) => ({ id: String(s.orden ?? i), nombre: s.nombre || '' }));
  const pautas = {}, ejercicios = {};
  ficha.sesiones.forEach((s, i) => {
    pautas[sesiones[i].id] = (s.ejercicios || []).filter((e) => porNombre[e.nombre]).map((e) => { ejercicios[porNombre[e.nombre].id] = porNombre[e.nombre]; return { ejercicio_id: porNombre[e.nombre].id, series: e.series }; });
  });
  return repartoPautado({ sesiones, pautas, ejercicios });
}
export async function cambioDeDias({ api }, fichaAntes, fichaNueva) {
  if (!fichaAntes?.sesiones?.length || !fichaNueva?.sesiones?.length || fichaAntes.sesiones.length === fichaNueva.sesiones.length) return [];
  const [a, b] = await Promise.all([repartoDe({ api }, fichaAntes), repartoDe({ api }, fichaNueva)]);
  return lineasCambioDias(a, b);
}
