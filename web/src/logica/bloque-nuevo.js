// (23/12/2026, encargo de Pelayo) El bloque nuevo de todos, a la vez: un cuestionario corto y, con lo que contesta cada uno, su
// bloque preparado en borrador (lo publica el coach). Aquí, el cuestionario: las fechas, los pasos, lo que se guarda y qué
// ejercicios salen en cada músculo. Lógica pura. Se guarda en lo que la app recuerda de cada atleta (migración 123), con una
// clave por bloque ('bloque:20270104') y otra por músculo ('bloque_ej:20270104_pectoral'): sin migración propia.
import { GRUPOS, NOMBRE_GRUPO } from './calculos.js';
import { OBJETIVOS, LUGARES, MINUTOS } from './cuestionario.js';
import { DIAS } from './cuestionario-inicial.js';
import { MATERIAL_PERFIL, sePuedeCon } from './material.js';
import { esPocoComun, sePuedeAlli } from './gimnasios.js';
import { normal } from './busqueda.js';

// El bloque: cuándo empieza y cuántas semanas dura; desde cuándo sale el cuestionario, hasta cuándo se puede cambiar lo enviado
// y hasta cuándo sigue saliendo a quien no lo ha enviado
export const BLOQUE = { inicio: '2027-01-04', semanas: 16, abre: '2026-12-28', cambia: '2026-12-30', cierra: '2027-01-02' };
export const claveBloque = (b = BLOQUE) => `bloque:${b.inicio.replace(/-/g, '')}`;
export const claveEjercicios = (grupo, b = BLOQUE) => `bloque_ej:${b.inicio.replace(/-/g, '')}_${grupo}`;

export const OBJETIVOS_NOMBRE = Object.fromEntries(OBJETIVOS);
export const DIAS_SEMANA = [2, 3, 4, 5, 6];
export const VOLUMEN = [['menos', 'Me sobra'], ['bien', 'Bien'], ['mas', 'Haría más']];
export const MARCAS = [['q', 'Quiero'], ['n', 'No quiero'], ['s', 'Sin material']];
export const MAX_PRIORIDAD = 2;
export const MAX_POR_MUSCULO = 80;
// Los músculos por los que se pregunta: los diez de siempre (antebrazo, aductores y lumbares los pone el coach)
export const MUSCULOS = GRUPOS.slice(0, 10);
export const PASOS = [
  ['dias', 'Tus días'], ['objetivo', 'Tu objetivo'], ['musculos', 'Tus músculos'], ['lugar', 'Dónde entrenas'], ['ejercicios', 'Tus ejercicios'], ['mas', 'Cómo vienes'],
];
export const LARGO = { detalle: 400, fecha_que: 120, deporte: 200, viajes: 300, mas: 600 };

// ---------- Lo que se guarda ----------
const de = (lista, v) => (lista.some(([k]) => k === v) ? v : null);
const varias = (lista, xs, max = 99) => [...new Set(Array.isArray(xs) ? xs : [])].filter((x) => lista.some(([k]) => k === x)).slice(0, max);
const texto = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
export function limpiar(d = {}) {
  const priorizar = varias(MUSCULOS, d.priorizar, MAX_PRIORIDAD);
  return {
    v: 1,
    dias: DIAS_SEMANA.includes(Number(d.dias)) ? Number(d.dias) : null,
    cuales: DIAS.map(([k]) => k).filter((k) => (d.cuales || []).includes(k)),
    minutos: MINUTOS.includes(Number(d.minutos)) ? Number(d.minutos) : null,
    objetivos: varias(OBJETIVOS, d.objetivos),
    detalle: texto(d.detalle, LARGO.detalle),
    fecha_que: texto(d.fecha_que, LARGO.fecha_que),
    fecha: FECHA.test(d.fecha || '') ? d.fecha : null,
    // (contestada: «ninguno en especial» es una lista vacía; sin contestar, null)
    priorizar: Array.isArray(d.priorizar) ? priorizar : null,
    quitar: varias(MUSCULOS, d.quitar, MAX_PRIORIDAD).filter((x) => !priorizar.includes(x)),
    lugar: de(LUGARES, d.lugar),
    // (sin contestar, null; «Nada», una lista vacía)
    material: Array.isArray(d.material) ? varias(MATERIAL_PERFIL, d.material) : null,
    volumen: de(VOLUMEN, d.volumen),
    deporte: texto(d.deporte, LARGO.deporte),
    viajes: texto(d.viajes, LARGO.viajes),
    mas: texto(d.mas, LARGO.mas),
    paso: Math.max(0, Math.min(PASOS.length - 1, Math.round(Number(d.paso)) || 0)),
    enviado: typeof d.enviado === 'string' && Number.isFinite(Date.parse(d.enviado)) ? d.enviado : null,
  };
}
// Las marcas de un músculo: { idEjercicio: 'q' | 'n' | 's' } ↔ { q: [ids], n: [ids], s: [ids] }
export function paraGuardarMarcas(marcas = {}, idsDelMusculo = []) {
  const out = { q: [], n: [], s: [] };
  for (const id of idsDelMusculo) if (out[marcas[id]] && out.q.length + out.n.length + out.s.length < MAX_POR_MUSCULO) out[marcas[id]].push(id);
  return out.q.length + out.n.length + out.s.length ? out : null;
}
export function leerMarcas(estados = {}, b = BLOQUE) {
  const out = {}, pre = claveEjercicios('', b);
  for (const [clave, v] of Object.entries(estados || {})) if (clave.startsWith(pre)) for (const [m] of MARCAS) for (const id of Array.isArray(v?.[m]) ? v[m] : []) if (typeof id === 'string') out[id] = m;
  return out;
}

// Lo que ya sabe la app, para que salga relleno (solo la primera vez): el cuestionario inicial y sus días de ahora
export function deLoQueSabe(c = null, { dias = null } = {}) {
  const lugar = c?.lugar || null;
  return limpiar({
    dias: DIAS_SEMANA.includes(Number(dias)) ? dias : c?.dias_semana, cuales: c?.inicial?.dias, minutos: c?.minutos_sesion,
    objetivos: c?.objetivos?.length ? c.objetivos : c?.objetivo ? [c.objetivo] : [], lugar, material: c?.material?.length ? c.material : null, deporte: c?.otros_deportes,
    fecha_que: c?.inicial?.meta_fecha > BLOQUE.inicio ? c.inicial.meta_que : '', fecha: c?.inicial?.meta_fecha > BLOQUE.inicio ? c.inicial.meta_fecha : null,
  });
}

// Lo que falta en un paso para poder seguir (null: nada)
export function falta(paso, d = {}) {
  if (paso === 'dias' && (!d.dias || !d.minutos)) return 'Elige cuántos días y cuántos minutos.';
  if (paso === 'dias' && d.cuales?.length && d.cuales.length < d.dias) return `Has elegido ${d.dias} días por semana: marca al menos ${d.dias}, o ninguno si te da igual.`;
  if (paso === 'objetivo' && !d.objetivos?.length) return 'Elige al menos un objetivo.';
  if (paso === 'musculos' && !Array.isArray(d.priorizar)) return 'Elige uno o dos músculos, o «Ninguno en especial».';
  if (paso === 'lugar' && !d.lugar) return 'Elige dónde vas a entrenar.';
  if (paso === 'lugar' && !conTodo(d) && !Array.isArray(d.material)) return 'Marca el material que tienes o, si no tienes nada, «Nada».';
  if (paso === 'mas' && !d.volumen) return 'Dinos qué tal el volumen de ahora.';
  return null;
}

// ---------- ¿Sale en Hoy? ----------
// 'pendiente' (sin enviar) | 'enviado' (se puede cambiar) | null
export function estado(d, hoy, b = BLOQUE) {
  if (!hoy || hoy < b.abre || hoy > b.cierra) return null;
  if (!d?.enviado) return 'pendiente';
  return hoy <= b.cambia ? 'enviado' : null;
}
export const empezado = (d) => !!d && !d.enviado && (d.paso > 0);

// ---------- Los ejercicios de cada músculo ----------
// ejercicios: la biblioteca; suyos: los ids de los que hace ahora; d: lo contestado (dónde y con qué)
// → [{ grupo, nombre, primeros: [ej], resto: [ej] }] Primero los que ya hace; luego los que puede hacer con lo que tiene, los más
// comunes antes (los grandes y los de la lista de siempre); en «resto», los demás y los que piden material que no tiene.
export const PRIMEROS = 10;
export const conTodo = (d) => !d?.lugar || d.lugar === 'gimnasio';
// (d.gim: su gimnasio, si ha dicho cuál es y qué hay; va aparte de lo contestado, con su propia clave)
const enGimnasio = (d) => !d?.lugar || d.lugar === 'gimnasio' || d.lugar === 'gimnasio_basico';
export const puedeHacer = (e, d) => !esPocoComun(e?.nombre) && (conTodo(d) || sePuedeCon(e?.nombre, d?.material || [])) && (!d?.gim || !enGimnasio(d) || sePuedeAlli(e?.nombre, d.gim));
export function porMusculo(ejercicios = [], { suyos = new Set(), d = null, comunes = null, marcas = {} } = {}) {
  const orden = new Map((comunes || []).map((n, i) => [normal(n), i]));
  const peso = (e) => orden.get(normal(e.nombre)) ?? 1000 + ((e.tipo || []).includes('basico') ? 0 : 1);
  return MUSCULOS.map(([grupo]) => {
    const xs = ejercicios.filter((e) => e && e.activo !== false && e.grupos_musculares?.[0] === grupo && !(e.tipo || []).includes('cardio'))
      .sort((a, b) => (suyos.has(b.id) - suyos.has(a.id)) || (puedeHacer(b, d) - puedeHacer(a, d)) || peso(a) - peso(b) || a.nombre.localeCompare(b.nombre, 'es'));
    // (lo que ya ha marcado no se esconde nunca)
    const cuantos = Math.max(PRIMEROS, xs.filter((e) => suyos.has(e.id)).length);
    const primeros = xs.filter((e, i) => marcas[e.id] || suyos.has(e.id) || (i < cuantos && puedeHacer(e, d)));
    return { grupo, nombre: NOMBRE_GRUPO[grupo], primeros, resto: xs.filter((e) => !primeros.includes(e)) };
  }).filter((g) => g.primeros.length || g.resto.length);
}
export function cuentaMarcas(ejs = [], marcas = {}) {
  const n = { q: 0, n: 0, s: 0 };
  for (const e of ejs) if (n[marcas[e.id]] != null) n[marcas[e.id]] += 1;
  return n;
}
// «2 que quieres, 1 que no»
export function textoMarcas(n) {
  const no = n.n + n.s;
  return [n.q ? `${n.q} que quieres` : '', no ? `${no} que no` : ''].filter(Boolean).join(', ');
}

// ---------- El cuestionario por dentro (24/12/2026, las 20 mejoras de Pelayo) ----------
// El orden en que se pregunta por los músculos: primero los que quiere priorizar; al final, a los que les quitaría trabajo
export function ordenMusculos(grupos = [], d = null) {
  const peso = (g) => (d?.priorizar?.includes(g.grupo) ? 0 : d?.quitar?.includes(g.grupo) ? 2 : 1);
  return grupos.map((g, i) => [g, i]).sort((a, b) => peso(a[0]) - peso(b[0]) || a[1] - b[1]).map(([g]) => g);
}
// Por qué carta empieza un músculo: la primera sin marcar (todas marcadas, -1)
export const primeraSinMarcar = (g, marcas = {}) => g.primeros.findIndex((e) => !marcas[e.id]);
// Los que quiere, en el orden en que los ha ido marcando (los de antes, primero)
export function losQueQuiere(grupos = [], marcas = {}) {
  const de = new Map(grupos.flatMap((g) => [...g.primeros, ...g.resto]).map((e) => [e.id, e]));
  return Object.entries(marcas).filter(([id, m]) => m === 'q' && de.has(id)).map(([id]) => de.get(id));
}
const enFrase = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`);
const nombres = (lista, xs) => (xs || []).map((x) => (lista.find(([k]) => k === x) || [])[1]).filter(Boolean);
export const diasYMinutos = (d) => [d?.dias ? `${d.dias} días` : '', d?.minutos ? `${d.minutos} minutos` : ''].filter(Boolean).join(', ');
// «Así lo recibe tu coach»: una línea por paso → [{ paso, titulo, lineas: [texto] }]
export function resumenDe(d = {}, { marcas = {}, grupos = [], molestias = 0 } = {}) {
  const dias = nombres(DIAS, d.cuales).map((x) => x.toLowerCase());
  const n = cuentaMarcas(grupos.flatMap((g) => [...g.primeros, ...g.resto]), marcas);
  const de = {
    dias: [diasYMinutos(d), dias.length ? enFrase(dias) : 'Los días, los que mejor vengan'],
    objetivo: [enFrase(nombres(OBJETIVOS, d.objetivos).map((x, i) => (i ? x.toLowerCase() : x))), d.detalle ? `«${d.detalle}»` : '', d.fecha_que],
    musculos: [d.priorizar?.length ? `Prioridad: ${enFrase(d.priorizar.map((x) => NOMBRE_GRUPO[x].toLowerCase()))}` : 'Ninguno en especial', d.quitar?.length ? `Menos trabajo: ${enFrase(d.quitar.map((x) => NOMBRE_GRUPO[x].toLowerCase()))}` : ''],
    lugar: [enFrase(nombres(LUGARES, [d.lugar])), d.gim && enGimnasio(d) ? [d.gim.nombre, d.gim.ciudad && !normal(d.gim.nombre).includes(normal(d.gim.ciudad)) ? d.gim.ciudad : ''].filter(Boolean).join(', ') : '', conTodo(d) ? '' : d.material?.length ? enFrase(nombres(MATERIAL_PERFIL, d.material).map((x, i) => (i ? x.toLowerCase() : x))) : 'Sin material'],
    ejercicios: [textoMarcas(n) || 'Los elige tu coach'],
    mas: [{ menos: 'Me sobra volumen', bien: 'El volumen, bien', mas: 'Haría más volumen' }[d.volumen] || '', molestias ? (molestias === 1 ? 'Una molestia' : `${molestias} molestias`) : '', d.deporte, d.viajes, d.mas ? `«${d.mas}»` : ''],
  };
  return PASOS.map(([paso, titulo]) => ({ paso, titulo, lineas: de[paso].filter(Boolean) }));
}
