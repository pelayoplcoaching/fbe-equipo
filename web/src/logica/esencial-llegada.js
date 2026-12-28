// (La llegada a FBE Esencial, 16/12/2026; propuesta aprobada por Pelayo a las 07:30, «Ponte con todos») Quien abre la app
// de iPhone por primera vez, sin cuenta: unas preguntas (las del cuestionario de FBE Esencial que no son de salud, y sus
// gustos), su plan (la rutina que le recomienda el mismo algoritmo de siempre, o «Primeras 4 semanas» si le toca) y, después,
// la cuenta y la compra. Sus respuestas se quedan en su iPhone (localStorage) hasta que crea la cuenta y paga: entonces
// rellenan su cuestionario (solo le queda lo de salud) y su rutina sale la primera. Lo de salud nunca se pregunta aquí:
// se pide después, con su consentimiento. Funciones puras (salvo leer y guardar), probadas en test/esencial-llegada.test.mjs.
import { OBJETIVOS, EXPERIENCIA, LUGARES, MATERIAL, MINUTOS } from './cuestionario.js';
import { preguntasGustos, limpiarGustos, gustosCompletos, necesitaPrimeras, enGimnasio } from './esencial-gustos.js';

export const CLAVE_LLEGADA = 'fbe-llegada-esencial';
// (8) El vídeo de bienvenida de Pelayo en «Ya eres de FBE Esencial»: la dirección de YouTube cuando lo grabe (sin él, no sale)
export const VIDEO_BIENVENIDA = null;
const DIAS_VALIDOS = [1, 2, 3, 4, 5, 6, 7];

// Los pasos de antes de la cuenta: [clave, título, campos del cuestionario]
export const PASOS_LLEGADA = [
  ['objetivo', 'Tu objetivo', ['objetivos']],
  ['tiempo', 'Tu experiencia y tu tiempo', ['experiencia', 'dias_semana', 'minutos_sesion']],
  ['lugar', 'Dónde y con qué', ['lugar', 'material']],
  ['gustos', 'Lo que te gusta', ['gustos']],
];

// Solo lo que vale (cada campo, una de sus opciones; lo demás fuera)
export function limpiarRespuestas(r = {}) {
  const de = (lista) => new Set(lista.map(([k]) => k));
  const out = {};
  const obj = (Array.isArray(r.objetivos) ? r.objetivos : []).filter((x) => de(OBJETIVOS).has(x));
  if (obj.length) out.objetivos = [...new Set(obj)];
  if (de(EXPERIENCIA).has(r.experiencia)) out.experiencia = r.experiencia;
  if (DIAS_VALIDOS.includes(Number(r.dias_semana))) out.dias_semana = Number(r.dias_semana);
  if (MINUTOS.includes(Number(r.minutos_sesion))) out.minutos_sesion = Number(r.minutos_sesion);
  if (de(LUGARES).has(r.lugar)) out.lugar = r.lugar;
  const mat = (Array.isArray(r.material) ? r.material : []).filter((x) => de(MATERIAL).has(x));
  if (mat.length) out.material = [...new Set(mat)];
  const g = limpiarGustos(r.gustos || {}, out);
  if (Object.keys(g).length) out.gustos = g;
  return out;
}

// Lo que le falta para pasar del paso: null o la frase
export function faltaEnPaso(clave, r = {}) {
  if (clave === 'objetivo' && !r.objetivos?.length) return 'Elige al menos un objetivo.';
  if (clave === 'tiempo' && (!r.experiencia || !r.dias_semana || !r.minutos_sesion)) return 'Dinos tu experiencia, cuántos días puedes entrenar y cuánto tiempo.';
  if (clave === 'lugar' && !r.lugar) return 'Elige dónde vas a entrenar.';
  if (clave === 'gustos' && !gustosCompletos(r.gustos || {}, r)) return 'Te queda alguna pregunta por contestar.';
  return null;
}
export const respuestasCompletas = (r = {}) => PASOS_LLEGADA.every(([k]) => !faltaEnPaso(k, r));
export const preguntasDeGustos = (r = {}) => preguntasGustos(r);

// Su plan: { primeras: true, casa } si empieza por «Primeras 4 semanas» (la misma criba que al elegir rutina), o
// { rutina, porque, nota, otras } con la que le recomienda el algoritmo (recomendar, de esencial-catalogo.js: se le pasa
// para no cargar el catálogo en este módulo). null si faltan respuestas.
export function planDeLlegada(r, recomendar) {
  const c = limpiarRespuestas(r);
  if (!respuestasCompletas(c)) return null;
  if (necesitaPrimeras({ experiencia: c.experiencia, gustos: c.gustos })) return { primeras: true, casa: !enGimnasio(c) };
  const lista = recomendar({ cuestionario: c, gustos: c.gustos || {} }) || [];
  if (!lista.length) return null;
  const [p, ...resto] = lista;
  return { primeras: false, rutina: p.rutina, porque: p.porque || [], nota: p.nota || null, otras: resto.map((x) => x.rutina) };
}

// Lo que pasa al cuestionario al crear la cuenta y comprar: los campos que ya contestó y sus gustos (sin nada de salud)
export function cuestionarioDeLlegada(r) {
  const c = limpiarRespuestas(r);
  const { gustos, ...resto } = c;
  return { ...resto, ...(gustos ? { gustos } : {}) };
}

// Lo que se guarda del plan que vio (para «Tu plan te espera» y la cabecera de los planes, sin cargar el catálogo):
// { rutina, primeras, titulo, dias, sitio }
export function datosDePlan(plan, textoMaterial = null) {
  if (!plan) return {};
  if (plan.primeras) return { rutina: null, primeras: true, titulo: 'Primeras 4 semanas', dias: 2, sitio: plan.casa ? 'En casa' : null };
  const r = plan.rutina || {};
  return { rutina: r.nombre || null, primeras: false, titulo: r.titulo || r.nombre || null, dias: Number(r.dias) || null, sitio: textoMaterial ? textoMaterial(r) : null };
}
// «Torso y pierna · Máquinas y mancuernas · 4 días · Gimnasio»: su plan en una línea
export function resumenPlan(x) {
  if (!x?.titulo) return '';
  return [x.titulo, x.dias ? `${x.dias} días` : null, x.sitio].filter(Boolean).join(' · ');
}

// ---------- En su iPhone ----------
// { respuestas, rutina (nombre), primeras, titulo, dias, sitio, t, usada } o null
const texto = (v, max = 160) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
export function leerLlegada(ls = globalThis.localStorage) {
  try {
    const x = JSON.parse(ls?.getItem(CLAVE_LLEGADA) || 'null');
    if (!x || typeof x !== 'object') return null;
    const dias = Number(x.dias);
    return { respuestas: limpiarRespuestas(x.respuestas || {}), rutina: texto(x.rutina), primeras: !!x.primeras, titulo: texto(x.titulo), dias: DIAS_VALIDOS.includes(dias) ? dias : null,
      sitio: texto(x.sitio, 80), t: Number(x.t) || 0, usada: !!x.usada };
  } catch { return null; }
}
export function guardarLlegada(datos, ls = globalThis.localStorage) {
  try {
    const previa = leerLlegada(ls) || {};
    const x = { ...previa, ...datos, respuestas: limpiarRespuestas((datos.respuestas ?? previa.respuestas) || {}), t: Date.now() };
    ls?.setItem(CLAVE_LLEGADA, JSON.stringify(x));
    return x;
  } catch { return null; }
}
// Ya pasó a su cuestionario: se marca, para no volver a rellenar nada ni enseñar «Tu plan te espera»
export function marcarLlegadaUsada(ls = globalThis.localStorage) { guardarLlegada({ usada: true }, ls); }
export function olvidarLlegada(ls = globalThis.localStorage) { try { ls?.removeItem(CLAVE_LLEGADA); } catch { /* */ } }
// ¿Tiene un plan visto y sin usar? (para «Tu plan te espera» y para rellenar el cuestionario)
export const llegadaPendiente = (x) => !!x && !x.usada && respuestasCompletas(x.respuestas || {}) && (!!x.rutina || x.primeras);
