// (1.0.5, punto 9) La carrera para quien va por su cuenta (FBE Esencial) y la petición de un plan en FBE Equipo. Lógica pura.
// Decisiones de Pelayo (16/12/2026): a las 14:18, «9 (después del lanzamiento): 5 y 10 km; 2 días a la semana; en los dos
// planes»; a las 14:35, también en FBE Equipo, opción a: el atleta pide el plan desde la app y le llega a Pelayo, que lo
// acepta con el asistente de carrera de siempre (en FBE Equipo nada cambia el plan sin su visto bueno). Visto bueno a los
// textos por adelantado (22:20).
// Apagado hasta después del lanzamiento: en FBE Esencial, la clave 'carrera_esencial' (APAGADO de esencial-respuestas.js; la
// enciende Pelayo en su panel, también para probarla en una cuenta); en FBE Equipo, PEDIR_CARRERA.
//
// Lo que hace la app con quien va por su cuenta, con las reglas de carrera ya aprobadas (R8-R18, R42-R44 de
// «claude/carrera-revision-experto-prompt.md»), que son las del asistente del coach (proponerPlan):
//   · Solo 5 o 10 km y 2 días a la semana (R15: con 2 días, un rodaje y la calidad o la tirada larga, alternando).
//   · Sin «avanzado» (criterio de Claude): sin coach que mire el plan, como mucho «intermedio» (sube un 7,5 % por semana).
//   · «Más de 60 años o vuelves de una lesión» lo marca él: plan prudente (R12, R13, R17).
//   · Su cuestionario de salud (el cribado de FBE Esencial): si pide valoración médica y aún no la tiene, no se prepara; si
//     solo la pide para lo vigoroso, va sin Z5 (R44).
//   · Elige los dos días de correr (de serie, miércoles y sábado, los del asistente); la semana de la carrera, como la deja el
//     asistente (los rodajes antes y la carrera su día).
//   · Fecha: la de su carrera, o la primera con la que el plan llega bien (R43).
import { proponerPlan, kmRecientes, SEMANAS_MIN, tramoDistancia, MAX_SEMANAS_PLAN, NIVELES_PLAN } from './carrera-plan.js';
import { sumarDias, lunesDe, desdeISO, diasEntre } from './fechas.js';

export const PEDIR_CARRERA = false;
export const CLAVE_CARRERA_ESENCIAL = 'carrera_esencial';
export const DISTANCIAS_ESENCIAL = [[5, '5 km'], [10, '10 km']];
export const DIAS_CORRER = 2;
// Lunes 1 … domingo 7
export const NOMBRE_DIA = { 1: 'Lunes', 2: 'Martes', 3: 'Miércoles', 4: 'Jueves', 5: 'Viernes', 6: 'Sábado', 7: 'Domingo' };
export const DIAS_DE_SERIE = [3, 6];
// Su nivel, en sus palabras (el del coach: «Empieza: menos de 6 meses corriendo con regularidad o menos de 15 km por semana»)
export const NIVELES_ESENCIAL = [
  ['empieza', 'Empiezo', 'Corro poco o nada, o llevo menos de 6 meses corriendo con regularidad'],
  ['intermedio', 'Ya corro', 'Llevo 6 meses o más corriendo con regularidad y unos 15 km a la semana'],
];
// FBE Equipo: lo que puede pedir (los días, de 2 a 6, como en el asistente; de serie, 2)
export const NIVELES_PETICION = [
  ['empieza', 'Empiezo'], ['intermedio', 'Ya corro'], ['avanzado', 'Corro mucho'],
];
export const ESTADOS_PETICION = { pendiente: 'Pendiente', aceptada: 'Aceptada', rechazada: 'No aceptada', anulada: 'Anulada' };

const isoDia = (iso) => ((desdeISO(iso).getDay() + 6) % 7) + 1;
const numero = (x) => { const n = Number(String(x ?? '').replace(',', '.')); return String(x ?? '').trim() !== '' && Number.isFinite(n) ? n : null; };
const kmTxt = (k) => String(Math.round(Number(k) * 10) / 10).replace('.', ',');

// ---------- su salud para correr (de su cuestionario de FBE Esencial) ----------
// resultado: el de su cribado (resultadoCribado); vistoBueno: el día en que dijo que su médico se lo ha dado (atletas)
export function saludParaCorrer({ resultado = null, vistoBueno = null } = {}) {
  if (!resultado || resultado === 'sin_valoracion' || vistoBueno) return { puede: true, sinZ5: false, texto: null };
  if (resultado === 'valorar_antes_vigoroso') {
    return { puede: true, sinZ5: true, texto: 'Hasta que tu médico te dé el visto bueno para el esfuerzo intenso, tu plan va sin series muy rápidas (sin Z5).' };
  }
  return { puede: false, sinZ5: true, texto: 'Antes de preparar una carrera, conviene que te valore tu médico. Cuando lo tengas, márcalo en tu cuestionario de salud.' };
}

// ---------- la fecha ----------
// El lunes en que empezaría (como el asistente: este lunes si hoy es lunes o martes; si no, el que viene)
export const lunesInicio = (hoy) => ([1, 2].includes(isoDia(hoy)) ? lunesDe(hoy) : sumarDias(lunesDe(hoy), 7));
// El domingo de la semana n (1 = la primera)
const domingoDe = (inicio, n) => sumarDias(inicio, 7 * (n - 1) + 6);

// La primera fecha (un domingo) con la que el plan llega bien (R43), desde las semanas mínimas (5 km, 6; 10 km, 8)
export function fechaPorDefecto(datos = {}) {
  const km = Number(datos.km);
  if (![5, 10].includes(km) || !datos.hoy) return null;
  const inicio = lunesInicio(datos.hoy);
  const min = SEMANAS_MIN[tramoDistancia(km)] + (datos.prudente ? 2 : 0);
  for (let n = min; n <= MAX_SEMANAS_PLAN; n++) {
    const fecha = domingoDe(inicio, n);
    const p = planEsencial({ ...datos, fecha });
    if (!p.error && p.viable?.ok) return fecha;
  }
  return domingoDe(inicio, MAX_SEMANAS_PLAN);
}

// ---------- el plan ----------
// Los dos días que elige: distintos, del 1 al 7, ordenados; si no, los de serie
export function diasValidos(dias) {
  const d = [...new Set((Array.isArray(dias) ? dias : []).map(Number).filter((x) => Number.isInteger(x) && x >= 1 && x <= 7))].sort((a, b) => a - b);
  return d.length === DIAS_CORRER ? d : [...DIAS_DE_SERIE];
}
// Las semanas del asistente con sus dos días: el rodaje (día 3) va a su primer día y la calidad o la tirada larga (día 6),
// al segundo. La semana de la carrera se queda como la deja el asistente.
export function moverDias(semanas = [], dias = DIAS_DE_SERIE) {
  const [a, b] = diasValidos(dias);
  const mapa = { 3: a, 6: b };
  return semanas.map((s) => (s.sesiones || []).some((x) => x.tipo === 'carrera') ? s
    : { ...s, sesiones: (s.sesiones || []).map((x) => (mapa[x.dia] ? { ...x, dia: mapa[x.dia] } : x)).sort((x, y) => (x.dia || 0) - (y.dia || 0)) });
}

// datos: { km (5 o 10), fecha, kmAhora, largaAhora, nivel, prudente, sinZ5, dias ([a, b]), hoy }
// → el plan del asistente (proponerPlan) con sus días, o { error }
export function planEsencial(datos = {}) {
  const km = Number(datos.km);
  if (![5, 10].includes(km)) return { error: 'Elige 5 o 10 km.' };
  if (!datos.fecha) return { error: 'Elige la fecha de tu carrera.' };
  const nivel = datos.nivel === 'empieza' ? 'empieza' : 'intermedio';
  const nombre = `Tu ${km} km`;
  const p = proponerPlan({
    km, fecha: datos.fecha, hoy: datos.hoy, dias: DIAS_CORRER, nivel,
    kmAhora: Math.max(0, Number(datos.kmAhora) || 0), largaAhora: Number(datos.largaAhora) > 0 ? Number(datos.largaAhora) : null,
    prudente: !!datos.prudente, sinZ5: !!datos.sinZ5, evento: { nombre, distancia_km: km, fecha: datos.fecha },
  });
  if (p.error) return p;
  return { ...p, nombre, semanas: moverDias(p.semanas, datos.dias) };
}

// Lo que va a la base (carrera_esencial_empezar): el plan sin lo que solo se enseña
export function paraGuardar(plan, { prudente = false } = {}) {
  if (!plan || plan.error) return null;
  return {
    km: plan.km, fecha: plan.fecha, nombre: plan.nombre, inicio: plan.semanas[0]?.lunes || plan.inicio, prudente: !!prudente,
    fases: plan.fases.map((f) => ({ nombre: f.nombre, semanas: f.semanas, ...(f.nota ? { nota: f.nota } : {}) })),
    semanas: plan.semanas.map(({ fase, ...s }) => s),
  };
}

// Lo que corre ahora, para rellenar las preguntas (de lo que ha apuntado las 4 últimas semanas)
export function loQueCorre(hechas = [], hoy) {
  const r = kmRecientes(hechas, hoy);
  return r ? { kmAhora: r.media, largaAhora: r.larga || null, nivel: r.media >= 15 ? 'intermedio' : 'empieza' } : null;
}

// ---------- el día a día ----------
// Las salidas de su plan de esta semana: [{ i (su sitio en la semana), s (la sesión), fecha (la de su día), hoy }]
export function salidasDeLaSemana(semanas = [], hoy) {
  const lunes = lunesDe(hoy);
  const w = (semanas || []).find((x) => x.lunes === lunes);
  return (w?.sesiones || []).map((s, i) => ({ i, s, fecha: s.dia ? sumarDias(lunes, s.dia - 1) : null }))
    .filter((x) => x.s && x.s.tipo !== 'descanso').map((x) => ({ ...x, hoy: x.fecha === hoy }));
}
// ¿Cuáles están hechas? Cada sesión de carrera hecha esta semana tacha la primera salida de su mismo nombre que quede: en
// las primeras semanas las dos salidas se llaman igual («Correr 1 y andar 1, × 10») y una sola no puede tachar las dos
export function salidasHechas(lista = [], hechas = [], hoy) {
  const lunes = lunesDe(hoy), dom = sumarDias(lunes, 6);
  const cuenta = new Map();
  for (const h of hechas || []) {
    const f = String(h?.fecha_realizada || '').slice(0, 10);
    if (f >= lunes && f <= dom && h?.cardio_hecho?.modalidad === 'carrera' && h?.nombre) cuenta.set(h.nombre, (cuenta.get(h.nombre) || 0) + 1);
  }
  const hechasI = new Set();
  for (const x of lista || []) {
    const t = tituloSalida(x?.s), n = cuenta.get(t) || 0;
    if (n > 0) { hechasI.add(x.i); cuenta.set(t, n - 1); }
  }
  return hechasI;
}
// ¿Esa salida ya está hecha? (con la lista de la semana, para las que se llaman igual)
export const salidaHecha = (hechas = [], salida, hoy, lista = [salida]) => !!salida && salidasHechas(lista, hechas, hoy).has(salida.i);
// La de hoy (o la siguiente que queda esta semana sin hacer)
export function salidaQueToca(semanas = [], hechas = [], hoy) {
  const todas = salidasDeLaSemana(semanas, hoy);
  const hechasI = salidasHechas(todas, hechas, hoy);
  const lista = todas.filter((x) => !hechasI.has(x.i));
  return lista.find((x) => x.hoy) || lista.find((x) => !x.fecha || x.fecha > hoy) || null;
}
// Su nombre (como la sesión que se apunta: el título o «Carrera …»)
export const tituloSalida = (s) => String(s?.titulo || (s?.tipo === 'larga' ? 'Tirada larga' : s?.tipo === 'calidad' ? 'Carrera de calidad' : 'Rodaje suave')).slice(0, 60);
// «Hoy» · «Mañana» · «El sábado»
export function cuandoSalida(fecha, hoy) {
  if (!fecha) return 'Esta semana';
  if (fecha === hoy) return 'Hoy';
  if (fecha === sumarDias(hoy, 1)) return 'Mañana';
  const d = diasEntre(hoy, fecha);
  return d > 1 && d < 7 ? `El ${NOMBRE_DIA[isoDia(fecha)].toLowerCase()}` : fecha;
}

// Lo que apunta al acabar (como en la sesión de carrera): { minutos, seg, km, fc_media, dolor, semaforo } → cardio_hecho o error
export function limpiarSalida({ minutos = '', seg = '', km = '', fc_media = '', dolor = '', semaforo = null } = {}) {
  const m = numero(minutos), s = numero(seg), k = numero(km), fc = numero(fc_media), d = numero(dolor);
  if (m == null || !Number.isInteger(m) || m < 1 || m > 600) return { error: 'Pon los minutos que has corrido (de 1 a 600).' };
  if (s != null && (!Number.isInteger(s) || s < 0 || s > 59)) return { error: 'Los segundos, de 0 a 59.' };
  if (k != null && (k <= 0 || k > 100)) return { error: 'Los kilómetros, de 0,1 a 100.' };
  if (fc != null && (!Number.isInteger(fc) || fc < 40 || fc > 230)) return { error: 'El pulso medio, de 40 a 230.' };
  if (d != null && (!Number.isInteger(d) || d < 0 || d > 10)) return { error: 'El dolor, de 0 a 10.' };
  const h = { modalidad: 'carrera', minutos: m };
  if (s) h.seg = s;
  if (k != null) h.km = Math.round(k * 100) / 100;
  if (fc != null) h.fc_media = fc;
  if (d != null) h.dolor = d;
  if (['verde', 'ambar', 'rojo'].includes(semaforo)) h.semaforo = semaforo;
  return { hecho: h };
}

// ---------- FBE Equipo: pedir un plan ----------
// → { peticion, error }. fecha: opcional (si no, Pelayo la propone); al menos una semana por delante.
export function limpiarPeticion({ km = 10, fecha = '', dias = 2, kmAhora = '', larga = '', nivel = 'empieza', nota = '' } = {}, hoy) {
  const k = Number(km);
  if (![5, 10].includes(k)) return { error: 'Elige 5 o 10 km.' };
  const f = String(fecha || '').trim();
  if (f && (!/^\d{4}-\d{2}-\d{2}$/.test(f) || !hoy || f < sumarDias(hoy, 7))) return { error: 'La carrera, como pronto dentro de una semana.' };
  const d = Number(dias);
  if (!Number.isInteger(d) || d < 2 || d > 6) return { error: 'Los días de correr, de 2 a 6.' };
  const ka = numero(kmAhora), la = numero(larga);
  if (ka != null && (ka < 0 || ka > 200)) return { error: 'Los km por semana, de 0 a 200.' };
  if (la != null && (la < 0 || la > 60)) return { error: 'Tu salida más larga, de 0 a 60 km.' };
  if (!NIVELES_PETICION.some(([x]) => x === nivel)) return { error: 'Elige tu nivel.' };
  const n = String(nota ?? '').trim().slice(0, 500);
  return { peticion: { distancia_km: k, fecha: f || null, dias: d, km_ahora: ka, larga_km: la, nivel, nota: n || null } };
}
// «Un plan de 10 km para el 15/3/2027, 2 días a la semana. Corre unos 12 km por semana (su salida más larga, 6 km); empieza.»
export function textoPeticion(p, { suya = false } = {}) {
  if (!p) return '';
  const quien = suya ? ['Corres', 'tu'] : ['Corre', 'su'];
  const nivel = ((suya ? NIVELES_PETICION : NIVELES_PLAN).find(([x]) => x === p.nivel) || [])[1];
  const partes = [`Un plan de ${kmTxt(p.distancia_km)} km${p.fecha ? ` para el ${fechaCorta(p.fecha)}` : ''}, ${p.dias} días a la semana.`];
  if (p.km_ahora != null) partes.push(`${quien[0]} unos ${kmTxt(p.km_ahora)} km por semana${p.larga_km ? ` (${quien[1]} salida más larga, ${kmTxt(p.larga_km)} km)` : ''}.`);
  if (nivel) partes.push(`Nivel: ${nivel.toLowerCase()}.`);
  return partes.join(' ');
}
const fechaCorta = (iso) => { const [y, m, d] = String(iso).split('-').map(Number); return `${d}/${m}/${y}`; };
// Lo que rellena el asistente del coach con una petición (HojaAsistente)
export function asistenteDePeticion(p) {
  if (!p) return null;
  return {
    evento: 'otra', nombre: `${kmTxt(p.distancia_km)} km`, km: String(p.distancia_km), fecha: p.fecha || '',
    dias: String(Math.max(2, Math.min(6, Number(p.dias) || 2))),
    ...(p.km_ahora != null ? { kmAhora: kmTxt(p.km_ahora) } : {}), ...(p.larga_km != null ? { larga: kmTxt(p.larga_km) } : {}),
    ...(p.nivel ? { nivel: p.nivel } : {}),
  };
}
// La pendiente (como mucho una), o la última resuelta en los 30 días anteriores (para decirle cómo quedó)
export function peticionQueEnsenar(lista = [], hoy) {
  const pend = (lista || []).find((x) => x.estado === 'pendiente');
  if (pend) return pend;
  const desde = sumarDias(hoy, -30);
  return (lista || []).filter((x) => ['aceptada', 'rechazada'].includes(x.estado) && String(x.resuelta_en || '').slice(0, 10) >= desde)
    .sort((a, b) => (String(a.resuelta_en) < String(b.resuelta_en) ? 1 : -1))[0] || null;
}

// ---------- los textos (visto bueno de Pelayo por adelantado, 16/12/2026, 22:20) ----------
export const TEXTOS_CARRERA = {
  filaEsencial: ['Prepara un 5 o un 10 km', 'Tu plan de carrera, 2 días a la semana, junto a tu fuerza'],
  filaEquipo: ['Pedir un plan de carrera', 'De 5 o 10 km: se lo pides a Pelayo y te lo prepara'],
  tituloEsencial: 'Prepara tu carrera',
  introEsencial: 'Un plan de 5 o 10 km para correr 2 días a la semana, sin dejar tu fuerza. Sube poco a poco, con una semana más suave de vez en cuando y una semana tranquila antes de la carrera. Usa las mismas reglas que Pelayo usa con sus atletas.',
  zonas: 'Tus zonas van por sensaciones: Z2 es poder hablar mientras corres; Z4, frases cortas; Z5, casi nada.',
  empezar: 'Empezar este plan',
  hecho: 'Tu plan está listo: lo tienes en Hoy y en «Tu carrera».',
  dejar: 'Dejar el plan de carrera',
  dejarConfirma: 'Se quitan las semanas que quedan y tu carrera. Lo que ya has corrido se queda.',
  dejado: 'Plan de carrera quitado',
  salidaHoy: 'Hoy toca correr',
  proxima: 'Tu próxima salida',
  apuntar: 'Apuntar la salida',
  apuntada: 'Salida apuntada',
  antesDeSalir: 'Antes de salir',
  sinSemana: 'Para apuntar tus salidas, tu plan de fuerza tiene que estar en marcha esta semana.',
  pedirTitulo: 'Pedir un plan de carrera',
  pedirIntro: 'Cuéntale a Pelayo qué quieres preparar. Te hace el plan con el asistente de carrera y, cuando lo acepte, lo verás en «Tu carrera».',
  pedir: 'Mandar la petición',
  pedido: 'Petición enviada a Pelayo',
  pendiente: 'Pelayo tiene tu petición: te avisará cuando tu plan esté listo.',
  anular: 'Anular la petición',
  rechazada: 'Pelayo no ha aceptado esta petición.',
};

// ---------- del panel del coach al asistente ----------
// Al aceptar una petición, el panel abre su ficha en Carrera y el asistente se abre con lo que pidió (en esta pestaña)
const CLAVE_INTENCION = 'fbe-asistente-peticion';
export function guardarIntencion(p) {
  try { sessionStorage.setItem(CLAVE_INTENCION, JSON.stringify({ atletaId: p.atleta_id, peticion: p })); } catch { /* sin almacenamiento: se abre a mano */ }
}
export function leerIntencion(atletaId) {
  try {
    const x = JSON.parse(sessionStorage.getItem(CLAVE_INTENCION) || 'null');
    if (x && x.atletaId === atletaId && x.peticion) { sessionStorage.removeItem(CLAVE_INTENCION); return x.peticion; }
  } catch { /* nada */ }
  return null;
}
