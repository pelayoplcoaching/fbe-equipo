// (3/12/2026, capítulo de sobrecarga progresiva, entrega 1) «¿Estoy progresando?», con respuesta: el estado de cada
// ejercicio (Subiendo, Tomando impulso, Igual, Atascado), «una repetición más también cuenta» y las líneas de cómo hacer
// cada repetición (subir con intención, pensar en el movimiento, dónde poner la atención). Funciones puras, probadas en
// test/progresar.test.mjs. Textos aprobados por Pelayo el 3/12/2026 (17:08). En la app no sale el libro del que sale el
// capítulo ni su autor. Las dos apps.
import { lunesDe, sumarDias, diasEntre } from './fechas.js';
import { tipoDe } from './seleccion.js';

export const ESTADOS = { subiendo: 'Subiendo', impulso: 'Tomando impulso', igual: 'Igual', atascado: 'Atascado' };
export const LINEA_IMPULSO = 'Has subido de peso: es normal hacer menos repeticiones. Estás tomando impulso.';
export const LINEA_UNA_MAS = 'Una repetición más que la semana pasada: eso es progresar.';
export const LINEA_INTENCION = 'Sube con decisión, lo más rápido que puedas sin perder la técnica, y baja controlando.';
export const LINEA_MOVIMIENTO = 'Con este peso, piensa en el movimiento, no en el músculo.';
export const TITULO_ATENCION = 'Dónde poner la atención';

const num = (v) => { if (v == null || v === '') return null; const n = Number(v); return Number.isFinite(n) ? n : null; };
const e1 = (kg, reps) => kg * (1 + reps / 30);
const IGUAL_KG = 0.01;

// ---------- El estado de un ejercicio ----------
// La marca de cada semana en un ejercicio: su peso de trabajo (el más alto de su mejor día), las repeticiones de su mejor
// serie con ese peso, las que suma con él y en cuántas series. series: [{ fecha, kg, reps }] (sin kilos: peso corporal).
// antesDe: lo de ese día en adelante no cuenta (lo de hoy, a medias). → de la más antigua a la más reciente
export function marcasPorSemana(series = [], { antesDe = null } = {}) {
  const dias = new Map();
  for (const s of series || []) {
    const reps = num(s?.reps);
    if (!s?.fecha || !(reps > 0) || (antesDe && s.fecha >= antesDe)) continue;
    const f = String(s.fecha).slice(0, 10);
    if (!dias.has(f)) dias.set(f, []);
    dias.get(f).push({ kg: Math.max(0, num(s.kg) ?? 0), reps });
  }
  const semanas = new Map();
  for (const [fecha, ss] of dias) {
    const kg = Math.max(...ss.map((x) => x.kg));
    const suyas = ss.filter((x) => Math.abs(x.kg - kg) < IGUAL_KG);
    const m = { fecha, semana: lunesDe(fecha), kg, reps: Math.max(...suyas.map((x) => x.reps)), total: suyas.reduce((t, x) => t + x.reps, 0), series: suyas.length };
    const ya = semanas.get(m.semana);
    // el mejor día de la semana: el de más peso; con el mismo, el de más repeticiones
    if (!ya || m.kg > ya.kg + IGUAL_KG || (Math.abs(m.kg - ya.kg) < IGUAL_KG && (m.total > ya.total || (m.total === ya.total && m.reps > ya.reps)))) semanas.set(m.semana, m);
  }
  return [...semanas.values()].sort((a, b) => (a.semana < b.semana ? -1 : 1));
}

// Una marca frente a otra: 1 (mejor), 0 (igual), -1 (peor) o 'impulso' (más peso y menos repeticiones: lo normal al subir)
export function compara(a, b) {
  if (!a || !b) return null;
  if (a.kg > b.kg + IGUAL_KG) return a.reps >= b.reps ? 1 : 'impulso';
  if (Math.abs(a.kg - b.kg) < IGUAL_KG) {
    // con las mismas series, lo que suman; si no (una serie de más o de menos), su mejor serie
    const [x, y] = a.series === b.series ? [a.total, b.total] : [a.reps, b.reps];
    return x > y ? 1 : x < y ? -1 : 0;
  }
  // menos peso: solo es mejor si con las repeticiones gana con claridad (un 2 % de 1RM estimado)
  return b.kg > 0 && e1(a.kg, a.reps) / e1(b.kg, b.reps) > 1.02 ? 1 : -1;
}

export const SEMANAS_ATASCO = 3;   // (como el motor: tendencia.semanasEstancado)
const HUECO_DIAS = 21;             // más de dos semanas sin hacerlo corta la cuenta

// → null | { estado: 'subiendo' | 'impulso' | 'igual' | 'atascado', texto, semanas, ultima, antes }
//   semanas: en «igual», las que lleva con la misma marca; en «atascado», las que lleva sin mejorarla.
// Una semana peor no se dice (un día peor no es ir hacia atrás) y, al volver de ella, se compara con la de antes. Hacen falta
// dos semanas con datos, y que la última sea de las tres últimas semanas.
export function estadoProgreso(series = [], { antesDe = null, hoy = null } = {}) {
  const w = marcasPorSemana(series, { antesDe });
  const n = w.length - 1;
  if (n < 1) return null;
  if (hoy && w[n].semana < sumarDias(lunesDe(hoy), -HUECO_DIAS)) return null;
  const seguidas = (i) => i > 0 && diasEntre(w[i - 1].semana, w[i].semana) <= HUECO_DIAS;
  if (!seguidas(n)) return null;
  // con qué se compara cada semana: con la anterior; si la anterior fue peor que la de antes (una mala semana, una descarga), con esa
  const ref = (i) => (i >= 2 && seguidas(i - 1) && compara(w[i - 1], w[i - 2]) === -1 ? w[i - 2] : w[i - 1]);
  const paso = (i) => compara(w[i], ref(i));
  const c = paso(n);
  const sal = (estado, semanas = null) => ({ estado, texto: ESTADOS[estado], semanas, ultima: w[n], antes: ref(n) });
  if (c === 'impulso') return sal('impulso');
  if (c === 1) return sal('subiendo');
  let k = 0;
  for (let i = n; i >= 1 && seguidas(i) && (paso(i) === 0 || paso(i) === -1); i--) k++;
  if (k >= SEMANAS_ATASCO) return sal('atascado', k);
  return c === 0 ? sal('igual', k + 1) : null;
}

// ---------- En la sesión ----------
// Hoy le toca más peso que la última vez: «Has subido de peso…» (antes de empezar el ejercicio). antes: las series de la
// última vez ([{ kg, reps }]); kgHoy: el peso que le propone hoy la app o su coach
export function subeDePesoHoy({ kgHoy = null, antes = [] } = {}) {
  const k = num(kgHoy);
  const previo = Math.max(0, ...(antes || []).filter((s) => num(s?.reps) > 0).map((s) => num(s.kg) ?? 0));
  return k != null && previo > 0 && k > previo + IGUAL_KG;
}

// Una repetición más que la semana pasada en esa misma serie, con el mismo peso. ahora y antes: { kg, reps };
// fechaAntes: el día de la última vez (tiene que ser de la semana pasada: si no, la frase no sería verdad)
export function unaMas({ ahora = null, antes = null, fechaAntes = null, hoy = null } = {}) {
  const r = num(ahora?.reps), r0 = num(antes?.reps);
  if (!(r > 0) || !(r0 > 0) || r < r0 + 1) return false;
  if (Math.abs((num(ahora.kg) ?? 0) - (num(antes.kg) ?? 0)) >= IGUAL_KG) return false;
  if (!fechaAntes || !hoy) return false;
  return lunesDe(String(fechaAntes).slice(0, 10)) === sumarDias(lunesDe(hoy), -7);
}
export const claveUnaMas = ({ atletaId, sesionId }) => `fbe-progresar-una-mas-${atletaId}-${sesionId}`;

// ---------- Cómo hacer cada repetición ----------
const plano = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const GUIADO = /maquina|multipower|smith|polea|cable|gironda|asistid|hammer|palanca|convergente/;
// Press, dominadas y remos con peso libre (ni máquinas ni ejercicios pequeños)
export function pideIntencion(ejercicio) {
  if (!ejercicio || ejercicio.por_tiempo) return false;
  const n = plano(ejercicio.nombre);
  if (tipoDe(ejercicio) === 'aislamiento' || GUIADO.test(n)) return false;
  return /^(press|dominadas?|remo)\b/.test(n);
}
// Los grandes con ocho repeticiones o menos
export function piensaMovimiento(ejercicio, pauta) {
  if (!ejercicio || ejercicio.por_tiempo || tipoDe(ejercicio) !== 'basico') return false;
  const tope = num(pauta?.reps_max) ?? num(pauta?.reps_min);
  return tope != null && tope > 0 && tope <= 8;
}

export const VECES_PISTA = 3;   // cada línea, las tres primeras sesiones de ese ejercicio
// La línea de un ejercicio antes de empezarlo (como mucho una):
//   atencion: la indicación de su ficha de técnica (los pequeños); vistas: { atencion, intencion, movimiento } (cuántas
//   sesiones la ha visto ya en ese ejercicio)
// → null | { clave: 'atencion' | 'intencion' | 'movimiento', titulo, texto }
export function pistaEjecucion({ ejercicio = null, pauta = null, atencion = '', vistas = {} } = {}) {
  if (!ejercicio || ejercicio.por_tiempo) return null;
  const queda = (k) => (Number(vistas?.[k]) || 0) < VECES_PISTA;
  const a = String(atencion || '').trim();
  if (a && tipoDe(ejercicio) !== 'basico' && queda('atencion')) return { clave: 'atencion', titulo: TITULO_ATENCION, texto: a };
  if (pideIntencion(ejercicio) && queda('intencion')) return { clave: 'intencion', titulo: null, texto: LINEA_INTENCION };
  if (piensaMovimiento(ejercicio, pauta) && queda('movimiento')) return { clave: 'movimiento', titulo: null, texto: LINEA_MOVIMIENTO };
  return null;
}
export const clavePista = (clave, { atletaId, ejercicioId }) => `fbe-progresar-${clave}-${atletaId}-${ejercicioId}`;
// Lo guardado en el móvil: { n: sesiones en que la ha visto, s: la última sesión }. → cuántas lleva sin contar esta sesión
export const vistasDe = (guardado, sesionId) => { const g = guardado && typeof guardado === 'object' ? guardado : {}; return g.s === sesionId ? Math.max(0, (Number(g.n) || 0) - 1) : Number(g.n) || 0; };
export const trasVerla = (guardado, sesionId) => { const g = guardado && typeof guardado === 'object' ? guardado : {}; return g.s === sesionId ? g : { n: (Number(g.n) || 0) + 1, s: sesionId }; };
