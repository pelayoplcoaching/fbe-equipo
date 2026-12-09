// (9/12/2026, nutrición: puesta a punto) Las miniaturas del recetario del equipo, por partes. Antes se pedían las 545 de una vez
// (unos 7,5 MB): con mala cobertura tardaban muchos segundos y, mientras, la lista enseñaba el dibujo de plato tipo de cada
// receta, así que se veían dibujos y fotos mezclados. Ahora cada tarjeta pide la suya al acercarse a la pantalla; las que se
// piden en un mismo momento salen juntas (hasta TANDA por petición, primero las últimas en asomar, que son las que se están
// viendo) y se recuerdan mientras la app esté abierta. Mientras llega su foto, la tarjeta enseña un hueco neutro (no el
// dibujo); el dibujo queda para la receta que de verdad no tiene foto o si la petición falla (y se reintenta al volver a verla).
import { useEffect, useRef, useState } from 'preact/hooks';
import { fotosDeRecetas } from '../datos/recetario-equipo.js';

export const TANDA = 24;
const ESPERA_MS = 60;
const MARGEN = '600px 0px';

let cuenta = null;                 // de qué cuenta son las fotos guardadas
let backendDe = null;
const fotos = new Map();           // id → 'data:…' | null (no tiene foto)
const fallidas = new Set();        // ids cuya petición falló (se reintentan al volver a asomar)
const pedidas = new Set();
const oyentes = new Map();         // id → Set(fn)
let cola = [];
let reloj = null;
let enCurso = false;

function deCuenta(uid, backend) {
  backendDe = backend;
  if (cuenta === uid) return;
  cuenta = uid; fotos.clear(); fallidas.clear(); pedidas.clear(); cola = [];
}
const avisar = (ids) => { for (const id of ids) for (const fn of oyentes.get(id) || []) fn(); };

async function vaciar() {
  reloj = null;
  if (enCurso || !cola.length || !backendDe) return;
  enCurso = true;
  const de = cuenta;
  // las últimas en asomar, primero: son las que se están viendo
  const ids = cola.splice(Math.max(0, cola.length - TANDA));
  try {
    const F = await fotosDeRecetas({ backend: backendDe }, ids);
    if (de === cuenta) for (const id of ids) { fotos.set(id, F[id] ?? null); fallidas.delete(id); }
  } catch {
    if (de === cuenta) for (const id of ids) { fallidas.add(id); pedidas.delete(id); }
  }
  enCurso = false;
  if (de === cuenta) avisar(ids);
  if (cola.length) vaciar();
}

function pedir(id) {
  if (!id || fotos.has(id) || pedidas.has(id)) return;
  pedidas.add(id); fallidas.delete(id); cola.push(id);
  if (!reloj && !enCurso) reloj = setTimeout(vaciar, ESPERA_MS);
}

// La foto ya traída de una receta (o undefined si aún no se sabe)
export const fotoEquipo = (id) => fotos.get(id);
// 'foto' | 'sin' (no tiene, o falló: su dibujo) | 'espera' (aún no ha llegado: un hueco neutro)
export function estadoFoto(id) {
  if (fotos.has(id)) return fotos.get(id) ? 'foto' : 'sin';
  return fallidas.has(id) ? 'sin' : 'espera';
}

// En una tarjeta: [ref, foto, estado]. El ref va en el elemento que se ve (la tarjeta); al acercarse a la pantalla, pide su foto
export function useFotoEquipo(id, { backend, uid }) {
  deCuenta(uid, backend);
  const ref = useRef(null);
  const [, pinta] = useState(0);
  useEffect(() => {
    if (!id) return undefined;
    const fn = () => pinta((x) => x + 1);
    if (!oyentes.has(id)) oyentes.set(id, new Set());
    oyentes.get(id).add(fn);
    let io = null;
    if (!fotos.has(id)) {
      const el = ref.current;
      if (!el || typeof IntersectionObserver !== 'function') pedir(id);
      else {
        io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { pedir(id); io.disconnect(); } }, { rootMargin: MARGEN });
        io.observe(el);
      }
    }
    return () => { io?.disconnect(); oyentes.get(id)?.delete(fn); if (!oyentes.get(id)?.size) oyentes.delete(id); };
  }, [id, uid]);
  return [ref, fotos.get(id) || null, estadoFoto(id)];
}

// (para las pruebas) empezar de cero
export function olvidarFotosEquipo() { cuenta = null; backendDe = null; fotos.clear(); fallidas.clear(); pedidas.clear(); oyentes.clear(); cola = []; if (reloj) clearTimeout(reloj); reloj = null; enCurso = false; }
