// (IA del iPhone, tercera tanda, 14/12/2026) «Importar una rutina» (coach): de un texto pegado (Notion, un PDF, una nota)
// o del texto leído de una foto o una captura, a las sesiones de un bloque en borrador. Un lector propio, sin IA (vale en
// la web): las sesiones («Día 1», «Lunes», «Torso A»…), cada ejercicio con sus series, repeticiones, RIR o RPE, descanso y
// tempo, y su ejercicio de la biblioteca por el nombre. Lo que no reconoce queda marcado para elegirlo a mano. En el
// iPhone con Apple Intelligence, para los nombres que no reconoce, el modelo solo elige de los parecidos de su biblioteca.
// Nada se crea sin que el coach lo revise.
import { llano, leerNumeros } from './ia-texto.js';

const DIAS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
const CABECERA = new RegExp(`^(?:#+\\s*)?(?:(?:dia|sesion|entreno|entrenamiento|day|workout|rutina)\\s*[a-z0-9]{0,3}\\b|(?:${DIAS.join('|')})\\b|(?:torso|pierna|piernas|upper|lower|push|pull|legs|full ?body|cuerpo completo|empuje|traccion|tiron)\\b(?:\\s+[a-z0-9]{1,2})?\\s*:?$)`);

// Los nombres de fuera, como suelen estar en la biblioteca
const SINONIMOS = [
  [/\bdb\b/g, 'mancuernas'], [/\bbb\b/g, 'barra'], [/\bsmith\b/g, 'multipower'], [/\bsquats?\b/g, 'sentadilla'], [/\bsentadillas\b/g, 'sentadilla'],
  [/\bbench press\b/g, 'press banca'], [/\bbench\b/g, 'press banca'], [/\bpress de banca\b/g, 'press banca'], [/\bpress de banco\b/g, 'press banca'],
  [/\bdeadlifts?\b/g, 'peso muerto'], [/\brdl\b/g, 'peso muerto rumano'], [/\bromanian\b/g, 'rumano'],
  [/\bpull ?ups?\b/g, 'dominadas'], [/\bchin ?ups?\b/g, 'dominadas supinas'], [/\bdominada\b/g, 'dominadas'],
  [/\blat pull ?downs?\b/g, 'jalon al pecho'], [/\bpull ?downs?\b/g, 'jalon'], [/\bjalones\b/g, 'jalon'],
  [/\brows?\b/g, 'remo'], [/\bohp\b/g, 'press militar'], [/\boverhead press\b/g, 'press militar'], [/\bshoulder press\b/g, 'press militar'],
  [/\bleg press\b/g, 'prensa'], [/\bleg extensions?\b/g, 'extension de cuadriceps'], [/\bleg curls?\b/g, 'curl femoral'],
  [/\bhip thrusts?\b/g, 'hip thrust'], [/\blunges?\b/g, 'zancadas'], [/\bzancada\b/g, 'zancadas'], [/\bcalf raises?\b/g, 'gemelos'],
  [/\blateral raises?\b/g, 'elevaciones laterales'], [/\bface ?pulls?\b/g, 'face pull'], [/\bdips\b/g, 'fondos'],
  [/\bpushdowns?\b/g, 'extension de triceps en polea'], [/\bskull ?crushers?\b/g, 'press frances'], [/\bflyes?\b/g, 'aperturas'],
  [/\bincline\b/g, 'inclinado'], [/\bdumbbells?\b/g, 'mancuernas'], [/\bbarbell\b/g, 'barra'], [/\bcable\b/g, 'polea'], [/\bmachine\b/g, 'maquina'],
  [/\bmancuerna\b/g, 'mancuernas'], [/\bpolea alta\b/g, 'polea alta'], [/\bmaq\.?\b/g, 'maquina'],
];
// Palabras que no dicen qué ejercicio es
const SOBRAN = new Set(['de', 'del', 'con', 'en', 'el', 'la', 'los', 'las', 'a', 'al', 'y', 'o', 'por', 'para', 'un', 'una']);

export function nombreLimpio(t) {
  let s = ` ${llano(t).replace(/[^a-z0-9/ ]+/g, ' ')} `;
  for (const [re, r] of SINONIMOS) s = s.replace(re, r);
  return s.replace(/\s+/g, ' ').trim();
}
const raizN = (w) => (w.length > 6 ? w.slice(0, 6) : w.replace(/(es|s)$/, ''));
const tokens = (t) => [...new Set(nombreLimpio(t).split(/[ /]+/).filter((w) => w && !SOBRAN.has(w)).map(raizN))];

// Lo parecido que es un nombre a otro (0 a 1): palabras en común (las del ejercicio, todas)
export function parecido(a, b) {
  const A = tokens(a), B = tokens(b);
  if (!A.length || !B.length) return 0;
  if (nombreLimpio(a) === nombreLimpio(b)) return 1;
  const comunes = A.filter((w) => B.includes(w)).length;
  return (2 * comunes) / (A.length + B.length);
}

// Los de la biblioteca más parecidos: [{ e, p }] de más a menos
export function parecidos(nombre, biblioteca = [], tope = 5) {
  return biblioteca.map((e) => ({ e, p: parecido(nombre, e.nombre) })).filter((x) => x.p > 0).sort((a, b) => b.p - a.p || a.e.nombre.length - b.e.nombre.length).slice(0, tope);
}

// El ejercicio de la biblioteca, si se reconoce sin dudas: { id, nombre } o null
export function reconocer(nombre, biblioteca = []) {
  const [a, b] = parecidos(nombre, biblioteca, 2);
  if (!a) return null;
  if (a.p === 1 || (a.p >= 0.75 && (!b || a.p - b.p >= 0.15))) return a.e;
  return null;
}

// ---------------------------------------------------------------- leer una línea

const num = (x) => Number(String(x).replace(',', '.'));
// { series, reps_min, reps_max, rir_objetivo, rpe_objetivo, descanso_seg, tempo, resto } de una línea (resto: el nombre)
export function leerPauta(linea) {
  let t = ` ${String(linea || '').replace(/[\u00d7\u2715]/g, 'x').replace(/[\u2013\u2014]/g, '-')} `;
  const p = {};
  const quitar = (re, f) => { const m = t.match(re); if (m) { f(m); t = t.replace(m[0], ' '); } return !!m; };
  // descanso: «descanso 2 min», «rest 90s», «2'», «90"», «2-3 min»
  quitar(/\b(?:descanso|desc\.?|rest|recuperaci[o\u00f3]n)\s*:?\s*(\d+(?:[.,]\d)?)\s*(?:-\s*\d+(?:[.,]\d)?)?\s*(min|m|'|s|seg|segundos|")?/i, (m) => { const v = num(m[1]); p.descanso_seg = /^(min|m|')$/i.test(m[2] || '') || (!m[2] && v <= 5) ? Math.round(v * 60) : Math.round(v); });
  if (p.descanso_seg == null) quitar(/(?:^|\s)(\d+(?:[.,]\d)?)\s*(?:-\s*\d+(?:[.,]\d)?)?\s*(min|')(?=\s|$)/i, (m) => { p.descanso_seg = Math.round(num(m[1]) * 60); });
  if (p.descanso_seg == null) quitar(/(?:^|\s)(\d{2,3})\s*(s|seg|segundos|")(?=\s|$)/i, (m) => { p.descanso_seg = Number(m[1]); });
  quitar(/\btempo\s*:?\s*(\d[-\s]?\d[-\s]?\d[-\s]?\d|\d{4})\b/i, (m) => { p.tempo = m[1].replace(/[-\s]/g, ''); });
  quitar(/@?\s*\brpe\s*:?\s*(\d+(?:[.,]5)?)(?:\s*-\s*(\d+(?:[.,]5)?))?/i, (m) => { p.rpe_objetivo = num(m[1]); });
  quitar(/\brir\s*:?\s*(\d)(?:\s*-\s*(\d))?/i, (m) => { p.rir_objetivo = Number(m[2] ?? m[1]); });
  // series y repeticiones: «4x8», «4 x 8-10», «3 series de 10 a 12», «3x10 reps», «4 sets of 6»
  const sr = quitar(/(?:^|\s)(\d{1,2})\s*(?:x|\*|series?\s*(?:de|x)?|sets?\s*(?:of|x)?)\s*(\d{1,2})(?:\s*(?:-|a|\/)\s*(\d{1,2}))?\s*(?:reps?|repeticiones|rep\.)?(?=\s|$|[,;.])/i, (m) => {
    p.series = Number(m[1]); p.reps_min = Number(m[2]); p.reps_max = Number(m[3] ?? m[2]);
  });
  if (!sr) quitar(/(?:^|\s)(\d{1,2})\s*series?\b/i, (m) => { p.series = Number(m[1]); });
  if (p.reps_min == null) quitar(/(?:^|\s)(\d{1,2})(?:\s*-\s*(\d{1,2}))?\s*(?:reps?|repeticiones)\b/i, (m) => { p.reps_min = Number(m[1]); p.reps_max = Number(m[2] ?? m[1]); });
  const valido = (k, a, b) => p[k] == null || (p[k] >= a && p[k] <= b);
  if (!valido('series', 1, 12)) delete p.series;
  if (!valido('reps_min', 1, 60) || !valido('reps_max', 1, 60) || (p.reps_max != null && p.reps_min != null && p.reps_max < p.reps_min)) { delete p.reps_min; delete p.reps_max; }
  if (!valido('rir_objetivo', 0, 6)) delete p.rir_objetivo;
  if (!valido('rpe_objetivo', 5, 10)) delete p.rpe_objetivo;
  if (!valido('descanso_seg', 15, 600)) delete p.descanso_seg;
  p.resto = t.replace(/^[\s\-*\u2022\u00b7|:;,.()\d]+(?=[a-z\u00e0-\u00ff])/i, ' ').replace(/[|\u00b7]+/g, ' ').replace(/[\s\-:;,.]+$/, '').replace(/\s+/g, ' ').trim();
  return p;
}
const tienePauta = (p) => p.series != null || p.reps_min != null;

// ---------------------------------------------------------------- leer el texto entero

// → { sesiones: [{ nombre, ejercicios: [{ texto, nombre, series, reps_min, reps_max, rir_objetivo?, rpe_objetivo?, descanso_seg?, tempo? }] }], sinLeer: [línea] }
export function leerRutina(texto) {
  const lineas = String(texto || '').split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 400);
  const sesiones = [];
  const sinLeer = [];
  let actual = null;
  const nueva = (nombre) => { actual = { nombre: nombre.slice(0, 80), ejercicios: [] }; sesiones.push(actual); };
  for (let i = 0; i < lineas.length; i++) {
    const l = lineas[i];
    const p = leerPauta(l);
    const plano = llano(l).replace(/^[#*\-\u2022\s]+/, '');
    if (!tienePauta(p) && CABECERA.test(plano) && plano.length <= 40) { nueva(l.replace(/^[#*\-\u2022\s]+/, '').replace(/[:\s]+$/, '')); continue; }
    if (tienePauta(p)) {
      let nombre = p.resto;
      // la pauta en una línea y el nombre en la de antes (tablas leídas de una foto)
      if (!/[a-z\u00e0-\u00ff]{3}/i.test(nombre) && actual?.pendiente) { nombre = actual.pendiente; actual.pendiente = null; }
      if (!/[a-z\u00e0-\u00ff]{3}/i.test(nombre)) { sinLeer.push(l); continue; }
      if (!actual) nueva('Día 1');
      if (actual.pendiente) { sinLeer.push(actual.pendiente); actual.pendiente = null; }
      const { resto, ...pauta } = p;
      if (actual.ejercicios.length < 20) actual.ejercicios.push({ texto: l, nombre: nombre.slice(0, 80), ...pauta });
      else sinLeer.push(l);
      continue;
    }
    // Ni cabecera ni pauta: puede ser el nombre de un ejercicio con la pauta en la línea siguiente
    if (/[a-z\u00e0-\u00ff]{3}/i.test(l) && l.length <= 80 && i + 1 < lineas.length && tienePauta(leerPauta(lineas[i + 1])) && !/[a-z\u00e0-\u00ff]{3}/i.test(leerPauta(lineas[i + 1]).resto)) {
      if (!actual) nueva('Día 1');
      if (actual.pendiente) sinLeer.push(actual.pendiente);
      actual.pendiente = l;
      continue;
    }
    sinLeer.push(l);
  }
  for (const s of sesiones) { if (s.pendiente) sinLeer.push(s.pendiente); delete s.pendiente; }
  return { sesiones: sesiones.filter((s) => s.ejercicios.length).slice(0, 7), sinLeer: sinLeer.slice(0, 60) };
}

// Cada ejercicio, con el de la biblioteca si se reconoce (ejercicio_id) y los parecidos para elegir
export function conBiblioteca(rutina, biblioteca = []) {
  return {
    ...rutina,
    sesiones: rutina.sesiones.map((s) => ({
      ...s,
      ejercicios: s.ejercicios.map((x) => {
        const e = reconocer(x.nombre, biblioteca);
        return { ...x, ejercicio_id: e?.id || null, ejercicio_nombre: e?.nombre || null, sugeridos: e ? [] : parecidos(x.nombre, biblioteca, 6).map((y) => ({ id: y.e.id, nombre: y.e.nombre })) };
      }),
    })),
  };
}

// ---------------------------------------------------------------- el modelo (solo para los que no reconoce)

export const INSTRUCCIONES_EJERCICIO = [
  'Te paso el nombre de un ejercicio de gimnasio, tal como lo escribió un entrenador, y una lista numerada de ejercicios de',
  'su biblioteca. Contesta solo con el número del que es el mismo ejercicio (mismo movimiento y mismo material). Si',
  'ninguno es el mismo, contesta 0.',
].join(' ');
export const textoParaEjercicio = (nombre, sugeridos = []) => [`Ejercicio: «${String(nombre).slice(0, 80)}»`, '', ...sugeridos.map((s, i) => `${i + 1}. ${s.nombre}`)].join('\n');
export const leerEjercicioElegido = (respuesta, sugeridos = []) => { const [k] = leerNumeros(respuesta, sugeridos.length, 1); return k ? sugeridos[k - 1] : null; };

// ---------------------------------------------------------------- lo que se crea

// Lo de cada ejercicio que va a la sesión (sin lo que no se ha dicho: el editor pone lo de siempre)
export function pautaParaGuardar(x) {
  const out = { ejercicio_id: x.ejercicio_id };
  for (const k of ['series', 'reps_min', 'reps_max', 'rir_objetivo', 'rpe_objetivo', 'descanso_seg', 'tempo']) if (x[k] != null) out[k] = x[k];
  if (out.rpe_objetivo != null && out.rir_objetivo == null) out.rir_objetivo = null;
  return out;
}
// «4 × 8–10 · RIR 2 · 2 min»
export function textoPauta(x) {
  const reps = x.reps_min == null ? null : x.reps_max != null && x.reps_max !== x.reps_min ? `${x.reps_min}–${x.reps_max}` : `${x.reps_min}`;
  const d = x.descanso_seg == null ? null : x.descanso_seg % 60 === 0 ? `${x.descanso_seg / 60} min` : x.descanso_seg > 60 ? `${Math.floor(x.descanso_seg / 60)} min ${x.descanso_seg % 60} s` : `${x.descanso_seg} s`;
  return [x.series != null && reps ? `${x.series} × ${reps}` : x.series != null ? `${x.series} series` : reps ? `${reps} reps` : null,
    x.rir_objetivo != null ? `RIR ${x.rir_objetivo}` : x.rpe_objetivo != null ? `RPE ${String(x.rpe_objetivo).replace('.', ',')}` : null, d, x.tempo ? `tempo ${x.tempo}` : null].filter(Boolean).join(' · ');
}
