// (3/12/2026, capítulo de técnica, motor 4) Cuándo un ejercicio ya pide su siguiente paso, o uno más fácil: la plancha
// que ya se aguanta, la goblet que ya no da para más, las dominadas con o sin ayuda y la elevación de piernas que no sale.
// Aprobado por Pelayo el 3/12/2026 (11:56); la goblet, con el criterio del libro (13:00): hacia los 45 kg, o antes si se
// atasca tres semanas (suele ser que no hay mancuerna más pesada). La app nunca cambia nada sola: en FBE Esencial lo
// propone en «Tu revisión de la semana» («Cambiar» / «Ahora no»); en FBE Equipo se lo dice al coach en Revisar.
// Lógica pura. fila: { nombre, hecho: [{ kg, reps }] (sus series de la última semana o sesión), estancado }
const plano = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

export const PROGRESION = {
  plancha: { segundos: 30, series: 2, una: 60 },
  goblet: { kg: 45 },
  asistidas: { ayudaKg: 10, reps: 8 },
  dominadas: { reps: 3 },
  piernas: { reps: 6 },
};

const series = (f) => (Array.isArray(f?.hecho) ? f.hecho : []).filter((s) => Number(s?.reps) > 0);
const maxReps = (xs) => Math.max(0, ...xs.map((s) => Number(s.reps) || 0));
const maxKg = (xs) => Math.max(0, ...xs.map((s) => Number(s.kg) || 0));

// a: cómo reconocer el destino entre sus alternativas (para «Cambiar»); destino: cómo se nombra en el texto
export const PROGRESIONES = [
  {
    clave: 'plancha-larga', sube: true,
    es: (n) => /\bplancha\b/.test(n) && !/lateral|palanca|copenhag|inversa|con rodillas|desde rodillas/.test(n),
    a: /palanca larga/, destino: 'la plancha a palanca larga',
    cumple: (xs) => xs.filter((s) => Number(s.reps) >= PROGRESION.plancha.segundos).length >= PROGRESION.plancha.series || maxReps(xs) >= PROGRESION.plancha.una,
    texto: () => 'Ya aguantas varias series de 30 segundos: es el momento de la plancha a palanca larga, con los codos más adelantados.',
    coach: () => 'ya aguanta varias series de 30 segundos. Siguiente paso: plancha a palanca larga.',
  },
  {
    clave: 'goblet-barra', sube: true,
    es: (n) => /goblet/.test(n),
    a: /^sentadilla (trasera|frontal|con barra)|^prensa/, destino: 'la sentadilla con barra o la prensa',
    cumple: (xs, f) => maxKg(xs) >= PROGRESION.goblet.kg || !!f?.estancado,
    texto: (xs) => (maxKg(xs) >= PROGRESION.goblet.kg
      ? `Con ${fmt(maxKg(xs))} kg en la goblet, lo que te frena ya suele ser sujetar la mancuerna, no tus piernas: es el momento de la sentadilla con barra o la prensa.`
      : 'La goblet lleva tres semanas sin subir. Si es porque no hay una mancuerna más pesada, es el momento de la sentadilla con barra o la prensa.'),
    coach: (xs) => (maxKg(xs) >= PROGRESION.goblet.kg
      ? `${fmt(maxKg(xs))} kg: con la mancuerna ya limita sujetarla. Siguiente paso: sentadilla con barra o prensa.`
      : 'tres semanas sin subir. Si no hay mancuerna más pesada, siguiente paso: sentadilla con barra o prensa.'),
  },
  {
    clave: 'dominadas-sin-ayuda', sube: true,
    es: (n) => /dominada/.test(n) && /asistid|con goma|con banda/.test(n),
    a: /^dominadas?\b(?!.*(asistid|goma|banda|lastr|negativ))/, destino: 'las dominadas sin ayuda',
    cumple: (xs) => xs.length > 0 && xs.every((s) => Number(s.reps) >= PROGRESION.asistidas.reps) && (maxKg(xs) === 0 || maxKg(xs) <= PROGRESION.asistidas.ayudaKg),
    texto: () => 'Ya haces tus series con muy poca ayuda: prueba las dominadas sin ayuda.',
    coach: () => 'series completas con poca ayuda. Siguiente paso: dominadas sin ayuda.',
  },
  {
    clave: 'dominadas-con-ayuda', sube: false,
    es: (n) => /^dominadas?\b/.test(n) && !/asistid|goma|banda|lastr|negativ/.test(n),
    a: /dominada.*(asistid|goma|banda)|(asistid|goma|banda).*dominada/, destino: 'las dominadas con ayuda',
    cumple: (xs) => xs.length > 0 && maxReps(xs) < PROGRESION.dominadas.reps,
    texto: () => 'Si no llegas a 3 dominadas por serie, con ayuda (en máquina o con goma) harás series completas y avanzarás antes.',
    coach: () => 'menos de 3 por serie. Mejor con ayuda (máquina o goma) para hacer series completas.',
  },
  {
    clave: 'piernas-rodillas', sube: false,
    es: (n) => /elevacion(es)? de piernas colgad|hanging leg raise/.test(n),
    a: /elevacion(es)? de rodillas|silla romana|captain/, destino: 'la elevación de rodillas',
    cumple: (xs) => xs.length > 0 && maxReps(xs) < PROGRESION.piernas.reps,
    texto: () => 'Si no llegas a 6 elevaciones de piernas, empieza por la de rodillas, colgado o en la silla romana: la misma técnica, con menos palanca.',
    coach: () => 'menos de 6 por serie. Mejor la elevación de rodillas, colgado o en silla romana.',
  },
];
function fmt(n) { return String(Math.round(Number(n) * 10) / 10).replace('.', ','); }

// La progresión que toca para ese ejercicio con lo que hizo, o null: { clave, sube, destino, texto, coach, a }
export function progresionDe(fila) {
  const n = plano(fila?.nombre);
  if (!n) return null;
  const xs = series(fila);
  for (const p of PROGRESIONES) {
    if (!p.es(n)) continue;
    if (!p.cumple(xs, fila)) return null;
    return { clave: p.clave, sube: p.sube, destino: p.destino, a: p.a, texto: p.texto(xs), coach: `${fila.nombre}: ${p.coach(xs)}` };
  }
  return null;
}

// Las de una semana (las filas de «Tu revisión de la semana»): una por ejercicio, con las series de todas sus sesiones
export function progresionesDeSemana(filas = []) {
  const porEj = new Map();
  for (const f of Array.isArray(filas) ? filas : []) {
    const id = f?.ejercicio_id;
    if (!id) continue;
    const x = porEj.get(id) || { ejercicio_id: id, nombre: f.nombre, hecho: [], estancado: false };
    x.hecho.push(...series(f));
    x.estancado ||= !!f.estancado;
    porEj.set(id, x);
  }
  const out = [];
  for (const f of porEj.values()) {
    const p = progresionDe(f);
    if (p) out.push({ ...p, ejercicio_id: f.ejercicio_id, nombre: f.nombre });
  }
  return out;
}

// Su alternativa que es ese destino (para «Cambiar»), o null. alternativas: [{ id, nombre }]
export function destinoEntre(p, alternativas = []) {
  if (!p?.a) return null;
  return (alternativas || []).find((x) => x?.id && p.a.test(plano(x.nombre))) || null;
}

// «Ahora no»: no vuelve a proponerlo hasta pasadas cuatro semanas
export const AHORA_NO_DIAS = 28;
export const claveAhoraNo = (atletaId, ejercicioId, clave) => `fbe-progresion-no:${atletaId}:${ejercicioId}:${clave}`;
export function ahoraNoVigente(guardado, hoy) {
  if (!guardado || !/^\d{4}-\d{2}-\d{2}/.test(String(guardado)) || !hoy) return false;
  return (Date.parse(`${String(hoy).slice(0, 10)}T12:00:00Z`) - Date.parse(`${String(guardado).slice(0, 10)}T12:00:00Z`)) / 864e5 < AHORA_NO_DIAS;
}
