// (4/12/2026, capítulo de periodización, entrega 3: el plan del año de FBE Equipo, migración 126; frases aprobadas por
// Pelayo el 4/12/2026 a las 10:02) Las fases del año de cada atleta, la fecha clave, los siete planes de partida (punto 9),
// dónde está y qué viene (punto 8) y lo que añade el cierre de un bloque (punto 16). Lógica pura.

// ---------- (8) Las fases ----------
export const TIPOS_FASE = [
  ['musculo', 'Ganar músculo'], ['fuerza', 'Fuerza'], ['definicion', 'Definición'], ['mantenimiento', 'Mantenimiento'],
  ['prueba', 'Preparar una prueba'], ['transicion', 'Transición'], ['especializacion', 'Especialización'], ['otra', 'Otra'],
];
export const NOMBRE_TIPO = Object.fromEntries(TIPOS_FASE);
export const FASE = { maxNombre: 60, maxNota: 600, maxDias: 371, maxQue: 60 };

const T = (f) => Date.parse(`${String(f).slice(0, 10)}T12:00:00Z`);
const dias = (a, b) => Math.round((T(b) - T(a)) / 864e5);
export const masDias = (f, n) => new Date(T(f) + n * 864e5).toISOString().slice(0, 10);
export const lunesDe = (f) => masDias(f, -((new Date(T(f)).getUTCDay() + 6) % 7));
const esFecha = (f) => /^\d{4}-\d{2}-\d{2}$/.test(String(f || ''));
const d10 = (f) => String(f || '').slice(0, 10);
export const fechaCorta = (f) => { const [, m, d] = d10(f).split('-'); return `${Number(d)}/${Number(m)}`; };
// semanas que faltan (redondeando hacia arriba: con 9 días, 2)
export const semanasHasta = (fecha, hoy) => Math.ceil(dias(hoy, fecha) / 7);

// Lo que se puede guardar de una fase → null (vale) | el error, en una frase
export function errorFase({ tipo, nombre, desde, hasta, nota } = {}) {
  if (!NOMBRE_TIPO[tipo]) return 'Elige el tipo de fase.';
  if (!String(nombre || '').trim()) return 'Ponle un nombre.';
  if (String(nombre).trim().length > FASE.maxNombre) return `El nombre, ${FASE.maxNombre} letras como mucho.`;
  if (!esFecha(desde) || !esFecha(hasta)) return 'Pon las dos fechas.';
  if (hasta < desde) return 'La fecha de fin va después de la de inicio.';
  if (dias(desde, hasta) > FASE.maxDias) return 'Una fase, un año como mucho.';
  if (nota && String(nota).length > FASE.maxNota) return `La nota, ${FASE.maxNota} letras como mucho.`;
  return null;
}
export function errorClave({ fecha, que } = {}) {
  if (!esFecha(fecha)) return 'Pon la fecha.';
  if (!String(que || '').trim()) return 'Di qué es (una competición, una boda, un viaje).';
  if (String(que).trim().length > FASE.maxQue) return `${FASE.maxQue} letras como mucho.`;
  return null;
}

// fases: las suyas (en cualquier orden) → ordenadas; la de ahora; la siguiente; la anterior (la última que acabó)
export const ordenar = (fases = []) => [...(fases || [])].sort((a, b) => d10(a.desde).localeCompare(d10(b.desde)) || d10(a.hasta).localeCompare(d10(b.hasta)));
export function dondeEnPlan(fases = [], hoy) {
  const fs = ordenar(fases);
  const ahora = fs.find((f) => d10(f.desde) <= hoy && hoy <= d10(f.hasta)) || null;
  const despues = fs.find((f) => d10(f.desde) > hoy) || null;
  const antes = [...fs].reverse().find((f) => d10(f.hasta) < hoy) || null;
  return { fases: fs, ahora, despues, antes };
}

// (8) Lo que ve el coach
export function textoFaltan(clave, hoy) {
  if (!clave?.fecha || !clave?.que) return null;
  const n = semanasHasta(d10(clave.fecha), hoy);
  if (n < 0) return null;
  if (n === 0) return `Esta semana: ${clave.que}.`;
  return n === 1 ? `Falta 1 semana para ${clave.que}.` : `Faltan ${n} semanas para ${clave.que}.`;
}
// El aviso de la fase que acaba sin bloque para lo siguiente: con dos semanas o menos para acabar, una fase después y ningún
// bloque (del atleta, no cancelado) que empiece en ella o cuelgue de ella. bloques: [{ id, fecha_inicio, estado, fase_id }]
export const AVISO_SIN_BLOQUE = { semanas: 2 };
export function avisoSinBloque({ fases = [], bloques = [], hoy } = {}) {
  const { ahora, despues } = dondeEnPlan(fases, hoy);
  if (!ahora || !despues) return null;
  const n = semanasHasta(d10(ahora.hasta), hoy);
  if (n > AVISO_SIN_BLOQUE.semanas) return null;
  const hay = (bloques || []).some((b) => b.estado !== 'cancelado' && (b.fase_id === despues.id || (b.fecha_inicio && d10(b.fecha_inicio) >= d10(despues.desde) && d10(b.fecha_inicio) <= d10(despues.hasta))));
  if (hay) return null;
  const k = Math.max(0, n);
  return `${ahora.nombre} acaba en ${k} ${k === 1 ? 'semana' : 'semanas'} y no hay bloque para lo siguiente.`;
}
// Los bloques de cada fase: los que cuelgan de ella y, sin fase puesta, los que empiezan dentro de sus fechas
export function bloquesDeFase(fase, bloques = []) {
  return (bloques || []).filter((b) => b.estado !== 'cancelado' && (b.fase_id ? b.fase_id === fase.id : !!b.fecha_inicio && d10(b.fecha_inicio) >= d10(fase.desde) && d10(b.fecha_inicio) <= d10(fase.hasta)));
}

// (8, decisión E) Lo que ve el atleta, en «Tu bloque»: «Tu plan» y «Ahora: {fase}, hasta el {fecha}. Después: {fase}.»
export const TITULO_ATLETA = 'Tu plan';
export function textoAhora(fases = [], hoy) {
  const { ahora, despues } = dondeEnPlan(fases, hoy);
  if (!ahora && !despues) return null;
  if (!ahora) return `Después: ${despues.nombre}, desde el ${fechaCorta(despues.desde)}.`;
  return `Ahora: ${ahora.nombre}, hasta el ${fechaCorta(ahora.hasta)}.${despues ? ` Después: ${despues.nombre}.` : ''}`;
}

// ---------- (16) El cierre de un bloque ----------
export const textoMarcas = (ejercicio, de, a) => `De la primera semana a la última: ${ejercicio}, de ${de} a ${a}.`;
export const textoTocaFase = (fase) => `Según su plan, ahora toca: ${fase}.`;
// La fase que toca al acabar un bloque (el que acaba el día fin): la que está en marcha el día siguiente o, si no hay, la
// siguiente que empieza
export function faseTrasBloque(fases = [], fin) {
  if (!fin) return null;
  const dia = masDias(d10(fin), 1);
  const fs = ordenar(fases);
  return fs.find((f) => d10(f.desde) <= dia && dia <= d10(f.hasta)) || fs.find((f) => d10(f.desde) > dia) || null;
}

// ---------- (9) Los siete planes de partida ----------
// Cada fase: tipo, nombre, semanas y una nota corta para el coach (solo la ve él; la revisa y la cambia en la app).
// clave: la fase que acaba en la fecha clave (el plan se cuenta hacia atrás desde ella; lo que va después, desde el día
// siguiente). Sin fecha clave, todo hacia delante desde el lunes que se elija.
export const PLANES = [
  {
    id: 'fisico', titulo: 'Físico, con una fecha', clave: 2, fases: [
      { tipo: 'musculo', nombre: 'Ganar músculo', semanas: 12, nota: 'Volumen alto en todos los grupos: subir series poco a poco y una semana suave cada 5 a 8. Comer algo por encima de lo que gasta.' },
      { tipo: 'definicion', nombre: 'Definición', semanas: 12, nota: 'Mantener los kilos y el esfuerzo; si la recuperación se resiente, quitar algo de series antes que peso. Comer por debajo de lo que gasta, con la proteína alta.' },
      { tipo: 'prueba', nombre: 'Antes de la fecha', semanas: 2, nota: 'Antes de la fecha: menos series, esfuerzo alto pero con menos series al límite, ejercicios que cansen menos (máquinas y poleas) y nada por debajo de 6 repeticiones.' },
      { tipo: 'transicion', nombre: 'Después', semanas: 2, nota: 'Entrenar más suave y más variado, sin series al límite, y volver poco a poco a comer lo que gasta.' },
    ],
  },
  {
    id: 'fuerza', titulo: 'Fuerza máxima, con una fecha', clave: 2, fases: [
      { tipo: 'musculo', nombre: 'Base', semanas: 8, nota: 'Repeticiones medias (6 a 12), bastantes series y mucha práctica de los básicos: es la base de lo que viene.' },
      { tipo: 'fuerza', nombre: 'Fuerza', semanas: 8, nota: 'Más peso y menos repeticiones en los básicos (3 a 6); el volumen baja algo; los accesorios siguen entre 8 y 12.' },
      { tipo: 'prueba', nombre: 'Afinar', semanas: 3, nota: 'Series pesadas de 1 a 3 repeticiones con margen; menos series cada semana; la última, muy suave para llegar fresco.' },
      { tipo: 'transicion', nombre: 'Transición', semanas: 2, nota: 'Nada pesado: repeticiones medias, ejercicios distintos y ganas de volver a empezar.' },
    ],
  },
  {
    id: 'fuerza-musculo', titulo: 'Fuerza y músculo', fases: [
      { tipo: 'musculo', nombre: 'Músculo', semanas: 6, nota: 'Repeticiones medias y altas (8 a 15) y más series; los básicos, sin bajar de 6.' },
      { tipo: 'fuerza', nombre: 'Fuerza', semanas: 6, nota: 'Los básicos entre 4 y 8 repeticiones, con algo menos de series; los accesorios, como antes.' },
      { tipo: 'musculo', nombre: 'Músculo', semanas: 6, nota: 'Vuelta al volumen, partiendo de los kilos que dejó la fase de fuerza.' },
      { tipo: 'fuerza', nombre: 'Fuerza', semanas: 6, nota: 'Otra vez pesado, intentando superar las marcas de la anterior.' },
    ],
  },
  {
    id: 'musculo-resistencia', titulo: 'Músculo y resistencia', fases: [
      { tipo: 'musculo', nombre: 'Músculo', semanas: 10, nota: 'La fuerza manda: tres días; el cardio, suave y lejos de los días de pierna.' },
      { tipo: 'otra', nombre: 'Resistencia', semanas: 8, nota: 'El cardio pasa a mandar: más minutos y algún día de intervalos. La fuerza se mantiene con dos días y menos series.' },
      { tipo: 'transicion', nombre: 'Transición', semanas: 2, nota: 'Las dos cosas en mínimos y sin apretar: recuperar antes del siguiente ciclo.' },
    ],
  },
  {
    id: 'rezagado', titulo: 'Un grupo rezagado', fases: [
      { tipo: 'especializacion', nombre: 'Especialización', semanas: 8, nota: 'El grupo rezagado, el primero de la sesión y dos o tres veces por semana, con más series; el resto, en mantenimiento (un tercio menos de series).' },
      { tipo: 'musculo', nombre: 'Equilibrar', semanas: 8, nota: 'Vuelta a un reparto equilibrado; el grupo que se especializó se queda en la parte alta de su rango.' },
      { tipo: 'transicion', nombre: 'Transición', semanas: 1, nota: 'Una semana suave antes de decidir qué grupo va ahora primero.' },
    ],
  },
  {
    id: 'seis-meses', titulo: 'Una fecha a seis meses', clave: 2, fases: [
      { tipo: 'musculo', nombre: 'Construir', semanas: 12, nota: 'Fuerza y músculo con un plan sencillo: la constancia importa más que apretar mucho.' },
      { tipo: 'definicion', nombre: 'Afinar', semanas: 10, nota: 'Si quiere verse más definido, comer algo menos y mantener los kilos; si no, seguir como en la fase anterior.' },
      { tipo: 'prueba', nombre: 'Las últimas semanas', semanas: 2, nota: 'Menos series y nada nuevo: llegar descansado y sin agujetas.' },
    ],
  },
  {
    id: 'menos-tiempo', titulo: 'Una temporada con menos tiempo', fases: [
      { tipo: 'mantenimiento', nombre: 'Mantener', semanas: 8, nota: 'Dos sesiones cortas por semana con lo principal y dos o tres series por ejercicio, cerca del límite. Mantener cuesta mucho menos que ganar.' },
      { tipo: 'musculo', nombre: 'Volver', semanas: 4, nota: 'La primera semana, con margen; después, subir series poco a poco hasta lo de antes.' },
    ],
  },
];
export const planDe = (id) => PLANES.find((x) => x.id === id) || null;
// plan: uno de PLANES; desde: el lunes de inicio; clave: la fecha clave (si el plan la usa) → [{ tipo, nombre, desde, hasta, nota }]
export function fasesDePlan(plan, { desde = null, clave = null } = {}) {
  if (!plan) return [];
  const fs = plan.fases;
  const out = new Array(fs.length);
  if (plan.clave != null && esFecha(clave)) {
    // hacia atrás desde la fecha clave hasta el principio; lo de después, desde el día siguiente
    let fin = d10(clave);
    for (let i = plan.clave; i >= 0; i--) {
      const ini = masDias(fin, -(fs[i].semanas * 7 - 1));
      out[i] = { ...fs[i], desde: ini, hasta: fin };
      fin = masDias(ini, -1);
    }
    let ini = masDias(d10(clave), 1);
    for (let i = plan.clave + 1; i < fs.length; i++) {
      const fin2 = masDias(ini, fs[i].semanas * 7 - 1);
      out[i] = { ...fs[i], desde: ini, hasta: fin2 };
      ini = masDias(fin2, 1);
    }
  } else {
    if (!esFecha(desde)) return [];
    let ini = lunesDe(desde);
    for (let i = 0; i < fs.length; i++) {
      const fin = masDias(ini, fs[i].semanas * 7 - 1);
      out[i] = { ...fs[i], desde: ini, hasta: fin };
      ini = masDias(fin, 1);
    }
  }
  return out.map(({ semanas, ...f }) => f);
}
export const semanasDePlan = (plan) => (plan?.fases || []).reduce((t, f) => t + f.semanas, 0);
