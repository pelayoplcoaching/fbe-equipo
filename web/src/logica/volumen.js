// (3/12/2026, capítulo de volumen, entrega 1) Cuánto entrenar: qué series cuentan, cuántas le tocan a cada músculo según
// el nivel y cómo se enseña. Funciones puras, probadas en test/volumen.test.mjs. Textos aprobados por Pelayo el 3/12/2026
// (19:38, Claude Doc «Capítulo de volumen: propuesta»). En la app no sale el libro del que sale el capítulo ni su autor.
// Las dos apps. Aquí no se decide nada del programa: solo se cuenta y se enseña (el árbol que añade o quita series va en
// la entrega 2).
import { num, NOMBRE_GRUPO } from './calculos.js';
import { sumarDias } from './fechas.js';
import { rpeCalibrado } from './calibracion.js';
import { tipoDe } from './seleccion.js';

const n0 = (v) => { if (v == null || v === '') return null; const x = Number(v); return Number.isFinite(x) ? x : null; };

// ---------- El nivel ----------
// 'principiante' | 'entre' (novato/intermedio de FBE Equipo: del mínimo del principiante al máximo del intermedio) |
// 'intermedio' | 'avanzado'
//   · FBE Equipo: el nivel que le ha puesto su coach; sin nivel puesto, intermedio.
//   · FBE Esencial (por su cuenta): lo que dijo en su cuestionario (sin contestar: principiante, como al elegir rutina).
const DE_EQUIPO = { novato: 'principiante', novato_intermedio: 'entre', intermedio: 'intermedio', avanzado: 'avanzado' };
const DE_EXPERIENCIA = { ninguna: 'principiante', menos_1: 'principiante', '1_3': 'intermedio', '3_5': 'avanzado', mas_5: 'avanzado' };
export const NOMBRE_NIVEL_VOLUMEN = { principiante: 'principiante', entre: 'entre principiante e intermedio', intermedio: 'intermedio', avanzado: 'avanzado' };
export function nivelVolumen({ nivel = null, experiencia = null, porSuCuenta = false } = {}) {
  if (porSuCuenta) return DE_EXPERIENCIA[experiencia] || 'principiante';
  return DE_EQUIPO[nivel] || 'intermedio';
}

// ---------- Series semanales por músculo, según el nivel ----------
// [principiante, intermedio, avanzado]. Los de brazo (bíceps y tríceps) se refieren a ejercicios solo de brazo.
const R3 = (a, b, c) => ({ principiante: a, intermedio: b, avanzado: c, entre: [a[0], b[1]] });
export const RANGOS_NIVEL = {
  espalda: R3([8, 12], [10, 20], [10, 30]),
  gluteo: R3([8, 12], [10, 20], [10, 30]),
  deltoides: R3([8, 12], [10, 20], [10, 25]),
  cuadriceps: R3([8, 10], [10, 15], [10, 20]),
  pectoral: R3([8, 10], [8, 15], [10, 20]),
  isquiotibiales: R3([6, 10], [8, 12], [8, 15]),
  biceps: R3([3, 6], [6, 10], [8, 20]),
  triceps: R3([3, 6], [6, 10], [8, 20]),
  abdominales: R3([3, 10], [6, 10], [6, 15]),
  gemelo: R3([3, 10], [6, 10], [6, 15]),
  antebrazo: R3([0, 6], [3, 8], [3, 10]),
};
// Aductores y lumbares trabajan de sobra de forma indirecta: sin mínimo, como siempre
const SIN_TABLA = [0, 20];
export const SOLO_DIRECTAS = ['biceps', 'triceps'];
// Dos límites fijos: por encima de 15 series, a los isquiotibiales les cuesta recuperarse; ningún músculo, más de 30
export const TOPE_ISQUIOS = 15;
export const TOPE_MUSCULO = 30;
export const topeDe = (grupo) => (grupo === 'isquiotibiales' ? TOPE_ISQUIOS : TOPE_MUSCULO);

export const rangoNivel = (grupo, nivel) => RANGOS_NIVEL[grupo]?.[nivel] || RANGOS_NIVEL[grupo]?.intermedio || SIN_TABLA;
const valido = (r) => Array.isArray(r) && r.length === 2 && Number.isFinite(r[0]) && Number.isFinite(r[1]);
// El rango de un músculo para un atleta: el que le haya puesto su coach manda; si no, el de su nivel
// → { rango: [min, max], propio: true | false }
export function rangoDe(objetivo, grupo, nivel) {
  const r = objetivo?.[grupo];
  return valido(r) ? { rango: r, propio: true } : { rango: rangoNivel(grupo, nivel), propio: false };
}
export const rangoVolumenNivel = (objetivo, grupo, nivel) => rangoDe(objetivo, grupo, nivel).rango;
// Lo que se guarda en la base (atletas.volumen_objetivo): solo los rangos válidos y distintos de los de su nivel
export function limpiarObjetivoNivel(obj, nivel) {
  const out = {};
  for (const g of Object.keys(NOMBRE_GRUPO)) {
    const r = obj?.[g];
    if (!Array.isArray(r)) continue;
    const [a, b] = r.map(Number);
    if (!Number.isFinite(a) || !Number.isFinite(b) || a < 0 || b < a || b > 60) continue;
    const d = rangoNivel(g, nivel);
    if (a === d[0] && b === d[1]) continue;
    out[g] = [a, b];
  }
  return Object.keys(out).length ? out : null;
}

// ---------- Qué series cuentan ----------
// Cuenta la que acaba cerca del límite: con cuatro repeticiones o menos de margen (RPE 6 o más) en los ejercicios grandes
// y con tres o menos (RPE 7 o más) en el resto. Sin esfuerzo apuntado, cuenta (sin dato, la app no castiga); las que van
// por tiempo, también. El margen se lee con su calibración (capítulo de esfuerzo): si se queda corto dos, su «me sobran
// 2» cuenta como «me sobran 4».
export const RPE_CUENTA = { grande: 6, resto: 7 };
export const esGrande = (ejercicio) => !!ejercicio && tipoDe(ejercicio) === 'basico';
export const TOPE_REPS_SERIE = 30;
export function cuentaSerie(serie, { grande = false, porTiempo = false, calibracion = null } = {}) {
  if (porTiempo) return true;
  // (capítulo de carga, 3/12/2026) una serie de más de 30 repeticiones es que el peso se quedó corto: no cuenta
  if (Number(serie?.reps) > TOPE_REPS_SERIE) return false;
  const r = n0(serie?.rpe);
  if (r == null || r <= 0) return true;
  return rpeCalibrado(r, calibracion) >= (grande ? RPE_CUENTA.grande : RPE_CUENTA.resto);
}

const vacio = () => ({ total: 0, directas: 0, indirectas: 0, lejos: 0, hechas: 0 });
const deLaSemana = (s, lunes, fin) => !!s?.fecha && s.fecha >= lunes && s.fecha <= fin && Number(s.reps) > 0;
const ejDe = (s, ejercicios) => ejercicios?.[s.ejercicio_id] || { nombre: s.ejercicio || '', grupos: s.grupos || [] };
const siCuenta = (s, e, calibracion) => cuentaSerie(s, { grande: esGrande(e), porTiempo: !!e?.por_tiempo, calibracion });

// Las series de una semana, músculo a músculo. Como siempre: el músculo principal del ejercicio cuenta una y los
// secundarios, media. series: el historial ([{ fecha, reps, rpe, ejercicio_id, ejercicio, grupos }]); lunes: el de la
// semana; ejercicios: { [id]: { nombre, tipo, grupos_musculares, por_tiempo } } (sin él, por el nombre).
// → { [grupo]: { total (las que contaron), directas, indirectas (ya a medias), lejos (las que no), hechas } }
export function volumenSemana(series = [], lunes, { ejercicios = {}, calibracion = null } = {}) {
  const out = {};
  if (!lunes) return out;
  const fin = sumarDias(lunes, 6);
  for (const s of series || []) {
    if (!deLaSemana(s, lunes, fin)) continue;
    const ok = siCuenta(s, ejDe(s, ejercicios), calibracion);
    (s.grupos || []).forEach((g, i) => {
      const x = (out[g] ||= vacio()), w = i === 0 ? 1 : 0.5;
      x.hechas += w;
      if (!ok) { x.lejos += w; return; }
      x.total += w;
      if (i === 0) x.directas += 1; else x.indirectas += 0.5;
    });
  }
  return out;
}
// Solo los totales ({ grupo: series que contaron }), para las barras y el mapa
export const totales = (vol = {}) => Object.fromEntries(Object.entries(vol).filter(([, x]) => x.total > 0).map(([g, x]) => [g, x.total]));

// Lo mismo desde lo pautado y lo hecho en una semana del programa (FBE Equipo): pautas: [{ id, ejercicio_id }];
// seriesPorPauta: { [pautaId]: [{ reps, rpe }] }
export function volumenDePautas(pautas = [], seriesPorPauta = {}, { ejercicios = {}, calibracion = null } = {}) {
  const out = {};
  for (const p of pautas || []) {
    const e = ejercicios?.[p.ejercicio_id];
    const grupos = e?.grupos_musculares || [];
    for (const s of seriesPorPauta?.[p.id] || []) {
      if (!(Number(s?.reps) > 0)) continue;
      const ok = siCuenta(s, e, calibracion);
      grupos.forEach((g, i) => {
        const x = (out[g] ||= vacio()), w = i === 0 ? 1 : 0.5;
        x.hechas += w;
        if (!ok) { x.lejos += w; return; }
        x.total += w;
        if (i === 0) x.directas += 1; else x.indirectas += 0.5;
      });
    }
  }
  return out;
}
// Lo pautado, con las directas aparte: pautas: [{ ejercicio_id, series }] → { [grupo]: { total, directas, indirectas } }
export function pautadoPorGrupo(pautas = [], ejercicios = {}) {
  const out = {};
  for (const p of pautas || []) {
    const n = Number(p.series) || 0;
    if (!n) continue;
    (ejercicios?.[p.ejercicio_id]?.grupos_musculares || []).forEach((g, i) => {
      const x = (out[g] ||= { total: 0, directas: 0, indirectas: 0 });
      x.total += n * (i === 0 ? 1 : 0.5);
      if (i === 0) x.directas += n; else x.indirectas += n * 0.5;
    });
  }
  return out;
}

// Con qué ejercicios sumó un músculo esa semana: [{ id, nombre, series (hechas), cuentan, lejos, cuenta (lo que suma),
// principal }], de lo que más sumó a lo que menos
export function ejerciciosDelMusculo(series = [], lunes, g, { ejercicios = {}, calibracion = null } = {}) {
  if (!g || !lunes) return [];
  const fin = sumarDias(lunes, 6);
  const por = new Map();
  for (const s of series || []) {
    if (!deLaSemana(s, lunes, fin)) continue;
    const i = (s.grupos || []).indexOf(g);
    if (i < 0) continue;
    const k = s.ejercicio_id || s.ejercicio || '?';
    const x = por.get(k) || { id: s.ejercicio_id || null, nombre: s.ejercicio || 'Ejercicio', series: 0, cuentan: 0, lejos: 0, cuenta: 0, principal: i === 0 };
    x.series += 1;
    if (siCuenta(s, ejDe(s, ejercicios), calibracion)) { x.cuentan += 1; x.cuenta += i === 0 ? 1 : 0.5; } else x.lejos += 1;
    por.set(k, x);
  }
  return [...por.values()].sort((a, b) => b.cuenta - a.cuenta || b.series - a.series || a.nombre.localeCompare(b.nombre, 'es'));
}

// ---------- Dónde cae ----------
// 'bajo' | 'dentro' | 'alto'. En los brazos el rango es de series directas (ejercicios solo de brazo); a quien empieza,
// lo que le llega de press y remos le vale para el mínimo (al principio, con eso crecen).
export function estadoMusculo(grupo, v = {}, [min, max], nivel = null) {
  const brazo = SOLO_DIRECTAS.includes(grupo);
  const x = brazo ? v.directas || 0 : v.total || 0;
  if (x > max) return 'alto';
  if (x >= min) return 'dentro';
  if (brazo && (nivel === 'principiante' || nivel === 'entre') && (v.total || 0) >= min) return 'dentro';
  return 'bajo';
}
// Lo que se compara con el rango (en los brazos, las directas)
export const valorDeRango = (grupo, v = {}) => (SOLO_DIRECTAS.includes(grupo) ? v.directas || 0 : v.total || 0);
export const pasaTope = (grupo, n) => Number(n) > topeDe(grupo);

// ---------- Los textos ----------
export const TEXTO_ESTADO = { bajo: 'Poco para tu nivel', dentro: 'En tu rango', alto: 'De sobra' };
export const TEXTO_ESTADO_COACH = { bajo: 'Poco para su nivel', dentro: 'En su rango', alto: 'De sobra' };
export const PIE_HOJA = 'Cuentan las series que acaban cerca de tu límite. El rango es orientativo: si avanzas, vas bien.';
export const PIE_HOJA_COACH = 'Cuentan las series que acaban cerca de su límite. El rango es orientativo: si avanza, va bien.';
const musculo = (g) => String(NOMBRE_GRUPO[g] || g).toLocaleLowerCase('es');
export const tituloHoja = (g, cuando = 'esta semana', { coach = false } = {}) => `${coach ? 'Sus' : 'Tus'} series de ${musculo(g)} ${cuando}`;
const series = (n) => `${num(n)} ${n === 1 ? 'serie' : 'series'}`;
// «9 series contaron. 2 se quedaron lejos: acabaste con más margen del que tocaba.» (solo si alguna se quedó lejos)
export function lineaContaron({ total = 0, lejos = 0 } = {}, { coach = false } = {}) {
  if (!(lejos > 0)) return null;
  return `${series(total)} ${total === 1 ? 'contó' : 'contaron'}. ${num(lejos)} se ${lejos === 1 ? 'quedó' : 'quedaron'} lejos: ${coach ? 'acabó' : 'acabaste'} con más margen del que tocaba.`;
}
// «6 directas y 5 que te llegan de press y remos.» (solo en los brazos)
export function lineaBrazos(grupo, { directas = 0, indirectas = 0 } = {}, { coach = false } = {}) {
  if (!SOLO_DIRECTAS.includes(grupo) || !(directas > 0 || indirectas > 0)) return null;
  const d = directas > 0 ? `${num(directas)} ${directas === 1 ? 'directa' : 'directas'}` : 'Ninguna directa';
  return indirectas > 0 ? `${d} y ${num(indirectas)} que ${coach ? 'le' : 'te'} llegan de press y remos.` : `${d}.`;
}
// (FBE Equipo, lo lee el coach) «Pectoral: 12 series pautadas; la semana pasada contaron 9.»
export const lineaPautadasContaron = (grupo, pautadas, contaron) => `${NOMBRE_GRUPO[grupo] || grupo}: ${series(pautadas)} ${pautadas === 1 ? 'pautada' : 'pautadas'}; la semana pasada ${contaron === 1 ? 'contó' : 'contaron'} ${num(contaron)}.`;
