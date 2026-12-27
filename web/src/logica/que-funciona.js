// (27/12/2026, encargo de Pelayo: «Qué le ha funcionado a cada uno. Un informe al cerrar el bloque: qué ejercicios suben y con cuántas
// series… Orienta, pero no demuestra: no hay grupo de control».) Lógica pura, solo para el coach: de cada ejercicio de un bloque, cuánto
// ha cambiado su 1RM estimado y con cuántas series a la semana; lo mismo por músculo, al lado de sus bloques anteriores; y el equipo.
// Las semanas de descarga no cuentan: ni para las series (son menos a propósito) ni para la marca (se levanta menos a propósito).
import { e1rm } from './calculos.js';

// Desde cuánto se dice que ha subido (o bajado). Al repetir una prueba de 1RM el resultado ya varía un 4,2 % (mediana de 32 estudios:
// doi 10.1186/s40798-020-00260-z). Decidido por Pelayo el 27/12/2026 a las 19:46
export const UMBRAL = 4;
export const MIN_SEMANAS = 4;     // con menos semanas con marca, no se dice nada
export const ORIENTA = 'Orienta, no demuestra: en el mismo bloque también cambian la comida, el sueño, el esfuerzo y la experiencia, y no hay nadie igual con quien comparar.';

const media = (xs) => (xs.length ? xs.reduce((t, x) => t + x, 0) / xs.length : null);
const mediana = (xs) => { const v = [...xs].sort((a, b) => a - b), n = v.length; return !n ? null : n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2; };
const r1 = (x) => (x == null ? null : Math.round(x * 10) / 10);
const esfuerzoDe = (s) => (s.rpe != null && s.rpe !== '' ? Number(s.rpe) : s.rir != null && s.rir !== '' ? 10 - Number(s.rir) : null);
const conReserva = (s) => { const e = esfuerzoDe(s); return Number(s.reps) + (e == null ? 0 : Math.max(0, 10 - e)); };
export const claseDe = (cambio) => (cambio == null ? null : cambio >= UMBRAL ? 'sube' : cambio <= -UMBRAL ? 'baja' : 'igual');

// semanas: las publicadas de un bloque ([{ id, numero, fecha_inicio, foco }]); sesiones: [{ id, semana_id }]; series: el historial (con
// sesion_id, ejercicio_id, ejercicio, grupos, kg, reps, rpe, rir)
// → null (sin nada hecho) | { semanas: n con algo hecho, ejercicios: [...], musculos: [...] }
export function queFunciona({ semanas = [], sesiones = [], series = [] }) {
  const W = [...semanas].filter((w) => w.fecha_inicio).sort((a, b) => a.numero - b.numero);
  const deSesion = new Map(sesiones.map((s) => [s.id, s.semana_id]));
  const orden = new Map(W.map((w, i) => [w.id, i]));
  const hechas = series.filter((s) => Number(s.reps) > 0 && orden.has(deSesion.get(s.sesion_id)));
  if (!hechas.length) return null;
  const suave = new Set(W.filter((w) => w.foco === 'descarga').map((w) => w.id));
  const normales = hechas.filter((s) => !suave.has(deSesion.get(s.sesion_id)));
  const usar = normales.length ? normales : hechas;
  const activas = new Set(usar.map((s) => deSesion.get(s.sesion_id)));   // las semanas con algo hecho
  const nSem = activas.size;

  const porEj = new Map();
  for (const s of usar) { if (!porEj.has(s.ejercicio_id)) porEj.set(s.ejercicio_id, []); porEj.get(s.ejercicio_id).push(s); }
  const ejercicios = [...porEj.entries()].map(([id, ss]) => {
    const porSemana = new Map();
    for (const s of ss) { const w = deSesion.get(s.sesion_id); if (!porSemana.has(w)) porSemana.set(w, []); porSemana.get(w).push(s); }
    const conKilos = ss.some((s) => Number(s.kg) > 0);
    const conEsf = ss.some((s) => esfuerzoDe(s) != null);
    // (la mejor marca de cada semana; con RPE apuntado, solo de las series que lo llevan: así son comparables)
    const marca = (xs) => { const v = xs.filter((s) => !conEsf || esfuerzoDe(s) != null).map((s) => (conKilos ? e1rm(s) || 0 : conReserva(s))).filter((x) => x > 0); return v.length ? Math.max(...v) : null; };
    const marcas = [...porSemana.entries()].sort(([a], [b]) => orden.get(a) - orden.get(b)).map(([, xs]) => marca(xs)).filter((x) => x != null);
    // (de la media de sus dos primeras semanas a la de las dos últimas: un solo día bueno o malo no decide)
    const bastan = marcas.length >= MIN_SEMANAS;
    const de = bastan ? media(marcas.slice(0, 2)) : null, a = bastan ? media(marcas.slice(-2)) : null;
    const cambio = bastan && conKilos && de > 0 ? r1(((a - de) / de) * 100) : null;
    const esfuerzos = ss.map(esfuerzoDe).filter((x) => x != null);
    return {
      ejercicio_id: id, nombre: ss[0].ejercicio || 'Ejercicio', grupo: (ss[0].grupos || [])[0] || null,
      semanas: porSemana.size, series: r1(ss.length / porSemana.size), total: ss.length, rpe: r1(media(esfuerzos)),
      kilos: conKilos, conEsfuerzo: conEsf, de: r1(de), a: r1(a), cambio, clase: claseDe(cambio), reps: bastan && !conKilos ? r1(a - de) : null,
    };
  });
  const rango = { sube: 0, igual: 1, baja: 2 };
  ejercicios.sort((x, y) => ((rango[x.clase] ?? 3) - (rango[y.clase] ?? 3)) || ((y.cambio ?? -999) - (x.cambio ?? -999)) || (y.total - x.total) || x.nombre.localeCompare(y.nombre, 'es'));

  // Por músculo: sus series de la semana (el principal cuenta 1 y los demás, media) y el cambio de los ejercicios que lo llevan de principal
  const M = new Map();
  for (const s of usar) (s.grupos || []).forEach((g, i) => M.set(g, (M.get(g) || 0) + (i === 0 ? 1 : 0.5)));
  const musculos = [...M.entries()].map(([grupo, n]) => {
    const suyos = ejercicios.filter((e) => e.grupo === grupo && e.cambio != null);
    const peso = suyos.reduce((t, e) => t + e.total, 0);
    const cambio = peso ? r1(suyos.reduce((t, e) => t + e.cambio * e.total, 0) / peso) : null;
    return { grupo, series: r1(n / nSem), cambio, clase: claseDe(cambio), ejercicios: suyos.length };
  }).sort((x, y) => y.series - x.series || String(x.grupo).localeCompare(String(y.grupo)));
  return { semanas: nSem, ejercicios, musculos };
}

// bloques: [{ id, numero, nombre, inicio, r: queFunciona }] de más nuevo a más viejo; el primero, el que se mira
// → por músculo, este bloque y los de antes (con dato): [{ grupo, bloques: [{ numero, series, cambio, clase }] }]. Solo donde hay algo que comparar
export function porMusculo(bloques, max = 4) {
  const con = bloques.filter((b) => b.r);
  if (!con.length) return [];
  return con[0].r.musculos.filter((m) => m.cambio != null).map((m) => ({
    grupo: m.grupo,
    bloques: con.map((b) => ({ id: b.id, numero: b.numero, ...(b.r.musculos.find((x) => x.grupo === m.grupo) || {}) })).filter((x) => x.cambio != null).slice(0, max)
      .map(({ id, numero, series, cambio, clase }) => ({ id, numero, series, cambio, clase })),
  }));
}

// El resumen, en una frase para el coach
export function fraseFunciona(r) {
  const n = (k) => r.ejercicios.filter((e) => e.clase === k).length;
  const juzgados = r.ejercicios.filter((e) => e.clase).length;
  if (!juzgados) return `Con ${r.semanas === 1 ? '1 semana' : `${r.semanas} semanas`} aún no se puede decir nada: hacen falta ${MIN_SEMANAS} con marca en el mismo ejercicio.`;
  const xs = [n('sube') ? `${n('sube')} ${n('sube') === 1 ? 'sube' : 'suben'}` : '', n('igual') ? `${n('igual')} ${n('igual') === 1 ? 'sigue' : 'siguen'} parecido` : '', n('baja') ? `${n('baja')} ${n('baja') === 1 ? 'baja' : 'bajan'}` : ''].filter(Boolean);
  return `De ${juzgados} ${juzgados === 1 ? 'ejercicio' : 'ejercicios'} con datos, ${xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`}.`;
}

const coma = (x) => String(x).replace('.', ',');
export const cambioTxt = (x) => (x == null ? '' : `${x > 0 ? '+' : x < 0 ? '−' : ''}${coma(Math.abs(x))} %`);
export const seriesTxt = (x) => `${coma(x)} ${x === 1 ? 'serie' : 'series'} a la semana`;

// Lo que se le manda al atleta por el chat, si el coach quiere (lo cambia antes): lo que sube, en positivo, y sin prometer nada
export function mensajeFunciona(r, { nombre = '', bloque = null } = {}) {
  const suben = r.ejercicios.filter((e) => e.clase === 'sube').slice(0, 4);
  const n = String(nombre || '').trim().split(/\s+/)[0];
  const cab = `Hola${n ? `, ${n}` : ''}. He repasado el bloque${bloque ? ` ${bloque}` : ''}.`;
  const n2 = (k) => r.ejercicios.filter((e) => e.clase === k).length;
  if (!suben.length && n2('baja') >= n2('igual')) return `${cab} No ha sido el mejor para subir kilos, y es normal que pase alguna vez. Para el siguiente te cambio un par de cosas y te lo cuento.`;
  if (!suben.length) return `${cab} Te has mantenido en casi todo, y mantener también es entrenar bien. Para el siguiente te cambio un par de cosas y te lo cuento.`;
  return `${cab} Lo que mejor ha ido:\n${suben.map((e) => `• ${e.nombre}: ${cambioTxt(e.cambio)} de fuerza estimada, con ${seriesTxt(e.series)}`).join('\n')}\nLo tengo en cuenta para el siguiente.`;
}

// ---------------------------------------------------------------- el equipo: el mismo ejercicio en varios atletas
// xs: [{ atleta_id, nombre, r }] → [{ nombre, n, suben, mediana, seriesSuben, seriesResto, atletas: [{ atleta_id, nombre, cambio, series }] }]
// (con 3 atletas o más; por el nombre del ejercicio, que en la biblioteca es único)
export const MIN_ATLETAS = 3;
export function delEquipo(xs) {
  const E = new Map();
  for (const x of xs || []) for (const e of x.r?.ejercicios || []) {
    if (e.cambio == null) continue;
    if (!E.has(e.ejercicio_id)) E.set(e.ejercicio_id, { nombre: e.nombre, grupo: e.grupo, atletas: [] });
    E.get(e.ejercicio_id).atletas.push({ atleta_id: x.atleta_id, nombre: x.nombre, cambio: e.cambio, series: e.series, clase: e.clase });
  }
  return [...E.values()].filter((e) => e.atletas.length >= MIN_ATLETAS).map((e) => {
    const suben = e.atletas.filter((a) => a.clase === 'sube'), resto = e.atletas.filter((a) => a.clase !== 'sube');
    return { ...e, n: e.atletas.length, suben: suben.length, mediana: r1(mediana(e.atletas.map((a) => a.cambio))),
      seriesSuben: r1(mediana(suben.map((a) => a.series))), seriesResto: r1(mediana(resto.map((a) => a.series))), atletas: e.atletas.sort((a, b) => b.cambio - a.cambio) };
  }).sort((a, b) => (b.suben / b.n - a.suben / a.n) || b.n - a.n || b.mediana - a.mediana || a.nombre.localeCompare(b.nombre, 'es'));
}
