// (27/12/2026, encargo de Pelayo: «Preparar una fecha. Para una competición de fuerza, Hyrox o una oposición: el camino hacia atrás, la
// descarga final y los intentos. Hoy solo existe para carreras».) Lógica pura, solo para el coach: las fases contadas hacia atrás desde
// el día (logica/plan-anual.js las guarda), las dos últimas semanas con sus fechas, los tres intentos y las marcas de cada prueba.
// Las cifras salen de estudios (FUENTES) o son criterio, y se dice cuál es cuál. Decidido por Pelayo el 27/12/2026 a las 19:46.
import { e1rm } from './calculos.js';
import { masDias, lunesDe, fechaCorta } from './plan-anual.js';

const T = (f) => Date.parse(`${String(f).slice(0, 10)}T12:00:00Z`);
const dias = (a, b) => Math.round((T(b) - T(a)) / 864e5);
const coma = (x) => String(x).replace('.', ',');

export const TIPOS_PRUEBA = [['fuerza', 'Competición de fuerza'], ['hyrox', 'Hyrox'], ['oposicion', 'Oposición']];
export const NOMBRE_PRUEBA = Object.fromEntries(TIPOS_PRUEBA);

// ---------------------------------------------------------------- el camino hacia atrás
// semanas: las ideales; min: hasta dónde se puede acortar si hay prisa. Se acorta siempre por el principio y nunca la última
export const CAMINOS = {
  fuerza: {
    antes: [
      { tipo: 'musculo', nombre: 'Base', semanas: 8, min: 0, nota: 'Repeticiones medias (6 a 12), bastantes series y mucha práctica de los tres levantamientos.' },
      { tipo: 'fuerza', nombre: 'Fuerza', semanas: 8, min: 2, nota: 'Más peso y menos repeticiones en los tres (3 a 6). Los accesorios siguen entre 8 y 12. Aquí van las semanas con más series.' },
      { tipo: 'fuerza', nombre: 'Series pesadas', semanas: 4, min: 2, nota: 'De 1 a 3 repeticiones, con margen y con las reglas de la competición (pausas y órdenes). El peso más alto, unas dos semanas antes del día.' },
      { tipo: 'prueba', nombre: 'Descarga final', semanas: 2, min: 2, nota: 'Primera semana: fuera accesorios y un tercio menos de series. Segunda: la mitad. Los kilos no bajan. Las fechas de cada cosa, en «Descarga final e intentos».' },
    ],
    despues: { tipo: 'transicion', nombre: 'Transición', semanas: 2, nota: 'Nada pesado: repeticiones medias, ejercicios distintos y ganas de volver a empezar.' },
  },
  hyrox: {
    antes: [
      { tipo: 'otra', nombre: 'Base', semanas: 8, min: 0, nota: 'Tres días de correr, casi todo suave, y dos de fuerza de cuerpo entero. Subir los kilómetros poco a poco: lo que más se lesiona es la rodilla y la pierna, por sobrecarga.' },
      { tipo: 'otra', nombre: 'Específico', semanas: 8, min: 2, nota: 'Un día de intervalos, uno de correr entre estaciones y uno largo y suave. Las estaciones, con el peso de su categoría. La fuerza se mantiene con dos días y menos series.' },
      { tipo: 'otra', nombre: 'Simulacros', semanas: 4, min: 1, nota: 'Partes de la carrera seguidas (1 km y una estación, varias veces) al ritmo del día. La fuerza, en lo mínimo.' },
      { tipo: 'prueba', nombre: 'Afinar', semanas: 2, min: 2, nota: 'Primera semana: un tercio menos de kilómetros y de series. Segunda: la mitad. La misma intensidad y los mismos días. Nada nuevo.' },
    ],
    despues: { tipo: 'transicion', nombre: 'Después', semanas: 2, nota: 'Suave y variado, sin intervalos ni series al límite.' },
  },
  oposicion: {
    antes: [
      { tipo: 'fuerza', nombre: 'Base', semanas: 8, min: 0, nota: 'Fuerza de cuerpo entero y correr suave. Aprender ya la técnica de cada prueba, con las normas de la convocatoria delante.' },
      { tipo: 'otra', nombre: 'Específico', semanas: 8, min: 2, nota: 'Cada prueba, dos veces por semana. Más tiempo a la que tenga más lejos de la marca que necesita.' },
      { tipo: 'otra', nombre: 'Simulacros', semanas: 4, min: 1, nota: 'Una vez por semana, las pruebas en el orden y con los descansos de la convocatoria. Apunta las marcas en la app.' },
      { tipo: 'prueba', nombre: 'Afinar', semanas: 2, min: 2, nota: 'Primera semana: un tercio menos de trabajo. Segunda: la mitad. La misma intensidad y nada nuevo.' },
    ],
    despues: { tipo: 'transicion', nombre: 'Después', semanas: 1, nota: 'Una semana suave antes de lo siguiente.' },
  },
};

// Las semanas van de lunes a domingo. Si el día cae de lunes a miércoles, esa semana casi no existe: la última es la anterior y esos
// días se le suman (así la descarga dura siempre entre 12 y 17 días)
export function ultimoLunes(fecha) {
  const l = lunesDe(fecha);
  return dias(l, fecha) <= 2 ? masDias(l, -7) : l;
}
// → { fases: [{ tipo, nombre, desde, hasta, nota, semanas }], semanas (las que hay), ideal, falta (semanas que no caben), sobra } | null
export function caminoHasta(tipo, { fecha, hoy }) {
  const c = CAMINOS[tipo];
  if (!c || !/^\d{4}-\d{2}-\d{2}$/.test(String(fecha || '')) || fecha <= hoy) return null;
  const lunesHoy = lunesDe(hoy), desdeYa = lunesHoy === hoy ? hoy : masDias(lunesHoy, 7);
  const ult = ultimoLunes(fecha);
  const hay = Math.max(0, Math.round(dias(desdeYa, ult) / 7) + 1);
  const n = c.antes.map((f) => f.semanas), ideal = n.reduce((a, b) => a + b, 0);
  let falta = Math.max(0, ideal - hay);
  // de la primera a la última: cada una hasta su mínimo; si aún no cabe, se quitan enteras por el principio, menos la última
  for (let i = 0; i < n.length - 1 && falta > 0; i++) { const q = Math.min(falta, n[i] - c.antes[i].min); n[i] -= q; falta -= q; }
  for (let i = 0; i < n.length - 1 && falta > 0; i++) { const q = Math.min(falta, n[i]); n[i] -= q; falta -= q; }
  if (falta > 0) { const k = n.length - 1; n[k] = Math.max(0, n[k] - falta); }
  const fases = [];
  let fin = fecha, lunes = ult;
  for (let i = c.antes.length - 1; i >= 0; i--) {
    if (!n[i]) continue;
    const { min, ...f } = c.antes[i];
    const desde = masDias(lunes, -7 * (n[i] - 1));
    fases.unshift({ ...f, semanas: n[i], desde, hasta: fin });
    fin = masDias(desde, -1); lunes = masDias(desde, -7);
  }
  // (sin ni una semana entera por delante: la descarga empieza hoy)
  if (!fases.length) { const { min, ...f } = c.antes[c.antes.length - 1]; fases.push({ ...f, semanas: 1, desde: hoy, hasta: fecha }); }
  const d1 = masDias(fecha, 1);
  fases.push({ ...c.despues, desde: d1, hasta: masDias(d1, c.despues.semanas * 7 - 1) });
  return { fases, semanas: hay, ideal, falta: Math.max(0, ideal - hay), sobra: Math.max(0, hay - ideal) };
}
export function fraseCamino(c, tipo) {
  if (!c) return '';
  const s = (n) => (n === 1 ? '1 semana' : `${n} semanas`);
  if (c.semanas < 3) return `${c.semanas ? `Queda${c.semanas === 1 ? '' : 'n'} ${s(c.semanas)}` : 'Queda menos de una semana'}: no da tiempo a preparar nada nuevo. Lo que toca es llegar descansado.`;
  if (c.falta) return `Hay ${s(c.semanas)} y lo ideal son ${c.ideal}: se acorta el principio. Las dos últimas no se tocan.`;
  if (c.sobra) return `Hay ${s(c.semanas)} y el camino son ${c.ideal}: empieza el ${fechaCorta(c.fases[0].desde)}. Hasta entonces, sigue con lo de ahora.`;
  return `${s(c.semanas)}, las justas.`;
}

// Las fases que ya tiene en esas fechas: las que empiezan antes se acortan y las demás se cambian → { acortar: [{ fase, hasta }], quitar: [fase] }
export function choques(fases, nuevas) {
  if (!nuevas?.length) return { acortar: [], quitar: [] };
  const ini = nuevas[0].desde, fin = nuevas[nuevas.length - 1].hasta;
  const acortar = [], quitar = [];
  for (const f of fases || []) {
    const a = String(f.desde).slice(0, 10), z = String(f.hasta).slice(0, 10);
    if (z < ini || a > fin) continue;
    if (a < ini) acortar.push({ fase: f, hasta: masDias(ini, -1) }); else quitar.push(f);
  }
  return { acortar, quitar };
}

// ---------------------------------------------------------------- las dos últimas semanas, con sus días
// [{ desde, hasta, titulo, texto }], en orden
export function descargaFinal(tipo, fecha) {
  const u = ultimoLunes(fecha), v = masDias(fecha, -1);
  const S1 = { desde: masDias(u, -7), hasta: masDias(u, -1), titulo: 'Penúltima semana' }, S2 = { desde: u, hasta: v, titulo: 'Última semana' };
  if (tipo === 'fuerza') {
    return [
      { ...S1, texto: 'Fuera los accesorios. En los tres levantamientos, un tercio menos de series. Los kilos no bajan.' },
      { desde: masDias(fecha, -10), hasta: masDias(fecha, -7), titulo: 'Último día pesado de sentadilla y de peso muerto', texto: 'Hasta el 90-92 % de su mejor marca, como el primer intento.' },
      { ...S2, texto: 'La mitad de las series.' },
      { desde: masDias(fecha, -6), hasta: masDias(fecha, -4), titulo: 'Último día pesado de banca', texto: 'También hasta el 90-92 %.' },
      { desde: masDias(fecha, -4), hasta: masDias(fecha, -3), titulo: 'Último entreno, corto', texto: 'Sentadilla y banca al 75-80 % y peso muerto al 70-75 %, dos o tres series de 1 a 3 repeticiones.' },
      { desde: masDias(fecha, -2), hasta: v, titulo: 'Sin entrenar', texto: 'Dos o tres días. Más de una semana parado, no.' },
    ].sort((a, b) => a.desde.localeCompare(b.desde) || b.hasta.localeCompare(a.hasta));
  }
  const que = tipo === 'hyrox' ? 'de kilómetros y de series' : 'de trabajo';
  return [
    { ...S1, texto: `Un tercio menos ${que}. La misma intensidad y los mismos días.` },
    { ...S2, texto: `La mitad ${que}. La misma intensidad, con menos repeticiones. Nada nuevo: ni ejercicios, ni zapatillas, ni comidas.` },
  ];
}
export const rangoDias = (x) => (x.desde === x.hasta ? `El ${fechaCorta(x.desde)}` : `Del ${fechaCorta(x.desde)} al ${fechaCorta(x.hasta)}`);

export const FUENTES = {
  fuerza: [
    ['Es lo que cuentan 364 levantadores de Estados Unidos y Canadá: 41-50 % menos de volumen en 7-10 días y casi 3 días sin entrenar. Es lo que hacen, no un ensayo que lo demuestre.', '10.1519/JSC.0000000000004177'],
    ['Los accesorios se quitan unas dos semanas antes: 11 levantadores de élite de Nueva Zelanda.', '10.1519/JSC.0000000000001292'],
    ['El primer intento, el 92 % de la mejor sentadilla del día: media de 10.672 participaciones.', '10.23736/S0022-4707.21.12140-1'],
    ['Los saltos que más fallan: 93.333 levantadores.', '10.1519/JSC.0000000000005276'],
  ],
  hyrox: [
    ['Bajar el volumen un 41-60 % en tres semanas como mucho, sin bajar la intensidad: 14 estudios en resistencia.', '10.1371/journal.pone.0282838'],
    ['Correr es más de la mitad del tiempo: 11 personas en un simulacro.', '10.3389/fphys.2025.1519240'],
    ['El 73 % de las lesiones fueron por sobrecarga: 89 personas seguidas 12 semanas.', '10.3389/fspor.2026.1937574'],
    ['Las semanas de cada fase son criterio: no hay ensayos que comparen planes.', null],
  ],
  oposicion: [
    ['Bajar el volumen un 41-60 % sin bajar la intensidad: 14 estudios en resistencia.', '10.1371/journal.pone.0282838'],
    ['Las semanas de cada fase son criterio. Las pruebas y las marcas, las de su convocatoria.', null],
  ],
};

// ---------------------------------------------------------------- los intentos
export const LEVANTAMIENTOS = [['sentadilla', 'Sentadilla'], ['banca', 'Press banca'], ['muerto', 'Peso muerto']];
export const NOMBRE_LEV = Object.fromEntries(LEVANTAMIENTOS);
export const PARTES = [0.92, 0.96, 1];
export const PASO = 2.5;
// Desde qué salto (kg) entre un intento y el siguiente se falla más (doi 10.1519/JSC.0000000000005276)
export const SALTO_MAX = { hombre: { sentadilla: 20, banca: 10, muerto: 20 }, mujer: { sentadilla: 10, banca: 4, muerto: 11 } };
const aPaso = (x) => Math.round(x / PASO) * PASO;

// objetivo: el tercero, en kilos → [primero, segundo, tercero], siempre subiendo; null si no hay de dónde partir
export function intentosDe(objetivo) {
  const c = aPaso(Number(objetivo) || 0);
  if (c < 4 * PASO) return null;
  const b = Math.min(aPaso(c * PARTES[1]), c - PASO);
  const a = Math.min(aPaso(c * PARTES[0]), b - PASO);
  return [a, b, c];
}
export function avisosIntentos(lev, xs, sexo) {
  const out = [], v = (xs || []).map(Number);
  if (v.length !== 3 || v.some((x) => !(x > 0))) return out;
  const max = SALTO_MAX[sexo]?.[lev];
  const ORD = ['primero', 'segundo', 'tercero'];
  for (let i = 1; i < 3; i++) {
    const s = Math.round((v[i] - v[i - 1]) * 100) / 100;
    if (s < 0) out.push(`El ${ORD[i]} pesa menos que el ${ORD[i - 1]}: en competición no se puede bajar.`);
    else if (max && s > max) out.push(`Del ${ORD[i - 1]} al ${ORD[i]} hay ${coma(s)} kg. Con más de ${max} se falla más.`);
  }
  if (v[2] > 0 && v[0] / v[2] > 0.95) out.push('El primero va muy justo: tiene que salir seguro, aunque sea un mal día.');
  return out;
}

const sinTildes = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// De su historial, la mejor marca reciente de cada levantamiento, por el nombre del ejercicio
const ES = {
  sentadilla: (n) => /sentadilla|\bsquat\b/.test(n) && !/goblet|bulgara|hack|frontal|multipower|smith|mancuerna|kettlebell|pesa rusa|sissy|pendulum|pendulo|cinta|landmine|zercher|cajon|split|salto|una pierna|a una/.test(n),
  banca: (n) => /press.*\bbanca\b|\bbench\b/.test(n) && !/inclinad|declinad|mancuerna|multipower|smith|maquina|cerrad|spoto|board|tabla/.test(n),
  muerto: (n) => /peso muerto|deadlift/.test(n) && !/rumano|\brdl\b|rigida|una pierna|unilateral|mancuerna|deficit|bloques|rack|trap|hexagonal|kettlebell|pesa rusa|snatch/.test(n),
};
export const SEMANAS_MARCA = 8;
export function marcasRecientes(series, hoy) {
  const desde = masDias(hoy, -7 * SEMANAS_MARCA), out = {};
  for (const s of series || []) {
    if (!s.fecha || s.fecha < desde || s.fecha > hoy) continue;
    const n = sinTildes(s.ejercicio), v = e1rm(s);
    if (!v) continue;
    for (const [k] of LEVANTAMIENTOS) if (ES[k](n) && (!out[k] || v > out[k].e1rm)) out[k] = { e1rm: v, ejercicio: s.ejercicio, kg: Number(s.kg), reps: Number(s.reps), rpe: s.rpe ?? (s.rir != null && s.rir !== '' ? 10 - Number(s.rir) : null), fecha: s.fecha };
  }
  return out;
}

export function mensajeIntentos(lev, { nombre = '', que = 'el día' } = {}) {
  const n = String(nombre || '').trim().split(/\s+/)[0];
  const ls = LEVANTAMIENTOS.filter(([k]) => lev?.[k]?.i?.every((x) => Number(x) > 0)).map(([k, t]) => { const [a, b, c] = lev[k].i.map(coma); return `• ${t}: ${a}, ${b} y ${c} kg`; });
  if (!ls.length) return '';
  return `Hola${n ? `, ${n}` : ''}. Los intentos para ${que}:\n${ls.join('\n')}\nEl primero, seguro. El segundo y el tercero los decidimos según salga el anterior.`;
}

// ---------------------------------------------------------------- las marcas de cada prueba (oposición y Hyrox)
// tiempo en segundos; en «tiempo», menos es mejor; en lo demás, más
export const UNIDADES = [['tiempo', 'Tiempo (menos es mejor)'], ['reps', 'Repeticiones'], ['seg', 'Segundos aguantando'], ['m', 'Metros'], ['cm', 'Centímetros'], ['kg', 'Kilos']];
export function leerValor(txt, unidad) {
  const t = String(txt ?? '').trim().replace(',', '.');
  if (!t) return null;
  if (unidad === 'tiempo' && t.includes(':')) {
    const xs = t.split(':');
    if (xs.length > 3 || xs.some((x) => !/^\d+(\.\d+)?$/.test(x)) || xs.slice(1).some((x) => Number(x) >= 60)) return null;
    return Math.round(xs.reduce((a, x) => a * 60 + Number(x), 0) * 10) / 10;
  }
  return /^\d+(\.\d+)?$/.test(t) && Number(t) > 0 ? Math.round(Number(t) * 100) / 100 : null;
}
const PONE = { reps: 'rep.', seg: 's', m: 'm', cm: 'cm', kg: 'kg' };
export function valorTxt(v, unidad) {
  if (v == null) return '';
  if (unidad !== 'tiempo') return `${coma(v)} ${PONE[unidad] || ''}`.trim();
  if (v < 60) return `${coma(v)} s`;
  const h = Math.floor(v / 3600), m = Math.floor((v % 3600) / 60), s = Math.round((v % 60) * 10) / 10, dos = (x) => (x < 10 ? `0${coma(x)}` : coma(x));
  return h ? `${h}:${dos(m)}:${dos(s)}` : `${m}:${dos(s)}`;
}
// m: { nombre, unidad, meta, registros: [{ f, v }] } → { hoy, primera, falta, lograda, texto }
export function comoVa(m) {
  const rs = [...(m.registros || [])].sort((a, b) => a.f.localeCompare(b.f));
  const hoy = rs[rs.length - 1] || null, primera = rs.length > 1 ? rs[0] : null;
  if (!hoy) return { hoy, primera, falta: null, lograda: false, texto: 'Sin marca todavía' };
  if (m.meta == null) return { hoy, primera, falta: null, lograda: false, texto: `Hoy, ${valorTxt(hoy.v, m.unidad)}` };
  const falta = Math.round((m.unidad === 'tiempo' ? hoy.v - m.meta : m.meta - hoy.v) * 100) / 100;
  const d = valorTxt(Math.abs(falta), m.unidad);
  return { hoy, primera, falta, lograda: falta <= 0, texto: falta <= 0 ? (falta < 0 ? `La tiene, con ${d} de margen` : 'La tiene, justa') : m.unidad === 'tiempo' ? `Le sobran ${d}` : `Le faltan ${d}` };
}

// Lo que se guarda (migración 159): { v, tipo, sexo?, lev?: { sentadilla: { objetivo, i: [a, b, c] } }, marcas?: [...] }. Lo que no valga, fuera
export function pruebaLimpia(x) {
  if (!x || typeof x !== 'object' || !NOMBRE_PRUEBA[x.tipo]) return null;
  const out = { v: 1, tipo: x.tipo };
  if (['hombre', 'mujer'].includes(x.sexo)) out.sexo = x.sexo;
  const kilos = (k) => { const n = Number(k); return n > 0 && n < 1000 ? Math.round(n * 100) / 100 : null; };
  const lev = {};
  for (const [k] of LEVANTAMIENTOS) { const l = x.lev?.[k]; const i = Array.isArray(l?.i) && l.i.length === 3 ? l.i.map(kilos) : null; if (i && i.every(Boolean)) lev[k] = { objetivo: kilos(l.objetivo) || i[2], i }; }
  if (Object.keys(lev).length) out.lev = lev;
  const marcas = (Array.isArray(x.marcas) ? x.marcas : []).slice(0, 20).map((m) => ({
    id: String(m?.id || '').slice(0, 40), nombre: String(m?.nombre || '').trim().slice(0, 60), unidad: UNIDADES.some(([u]) => u === m?.unidad) ? m.unidad : 'reps',
    meta: Number(m?.meta) > 0 ? Number(m.meta) : null,
    registros: (Array.isArray(m?.registros) ? m.registros : []).filter((r) => /^\d{4}-\d{2}-\d{2}$/.test(String(r?.f)) && Number(r?.v) > 0).map((r) => ({ f: r.f, v: Number(r.v) })).sort((a, b) => a.f.localeCompare(b.f)).slice(-40),
  })).filter((m) => m.id && m.nombre);
  if (marcas.length) out.marcas = marcas;
  return out;
}
