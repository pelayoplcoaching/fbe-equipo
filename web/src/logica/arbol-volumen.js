// (4/12/2026, capítulo de volumen, entrega de FBE Esencial; reglas, decisión B y frases aprobadas por Pelayo el 3/12/2026 a
// las 19:38) Lo que hay que mirar antes de subirse a la escalera del atasco, y la salida nueva: quitar trabajo. Lógica
// pura, probada en test/arbol-volumen.test.mjs. FBE Esencial lo aplica; en FBE Equipo solo se propone. En la app no sale
// el libro ni su autor.
//
// Cuando un ejercicio lleva tres semanas sin moverse, la app pasa por estas preguntas en orden y se para en la primera que
// falla:
//   1. ¿Ha venido?        Si se saltó la mitad o más de sus sesiones, no es un atasco (lo lleva la constancia).
//   2. ¿Se recupera?      Si no: una serie menos en ese ejercicio durante dos semanas, y se vuelve a mirar.
//   3. ¿Aprieta?          Con dudas sobre su esfuerzo: antes, una serie de referencia (capítulo de esfuerzo).
//   4. ¿Lo apunta?        Si le faltan series por apuntar, la app no decide: le pide que las apunte.
//   5. ¿Lo hace bien?     Se lo pregunta. «No siempre» o sin contestar: dos semanas bajando más despacio (primer peldaño).
//   6. Entonces sí:       una serie más, sin pasar el máximo de su nivel para ese músculo (segundo peldaño).
// Y dos reglas que lo cierran: si con más va peor, se quita y ese es su punto (doce semanas sin proponer más para ese
// músculo); si va bien, no se toca.
import { NOMBRE_GRUPO } from './calculos.js';

export const VOL_ARBOL = { dura: 2, minSeries: 2, sinMenosHasta: 4, punto: 12, faltaParte: 0.5, apuntaParte: 1 / 3, lejosParte: 0.5 };
const DIA = 864e5;
const semanasEntre = (a, b) => Math.round((Date.parse(`${String(b).slice(0, 10)}T12:00:00Z`) - Date.parse(`${String(a).slice(0, 10)}T12:00:00Z`)) / (7 * DIA));
const n0 = (x) => (x == null || x === '' || !Number.isFinite(Number(x)) ? null : Number(x));
const minus = (s) => String(s || '').charAt(0).toLowerCase() + String(s || '').slice(1);
const mayus = (s) => String(s || '').charAt(0).toUpperCase() + String(s || '').slice(1);
const musculo = (g) => String(NOMBRE_GRUPO[g] || g || '').toLocaleLowerCase('es');

export const claveMenos = (ejercicioId) => `menos:${ejercicioId}`;
export const clavePunto = (grupo) => `volumen:${grupo}`;
export const claveTecnica = (ejercicioId) => `tecnica:${ejercicioId}`;

// ---------- 1. ¿Ha venido? ----------
// hechas y previstas: las sesiones de esa semana. Se saltó la mitad o más: esa semana no cuenta para un atasco
export const vinoPoco = (hechas, previstas) => n0(previstas) > 0 && (n0(hechas) ?? 0) / previstas <= VOL_ARBOL.faltaParte;

// ---------- 2. ¿Se recupera? ----------
// llegaMal: llegó regular o mal a la mitad o más de sus sesiones; checkin: su último check-in ({ energia, recuperacion }, de
// 1 a 5); molestia: tiene una molestia abierta en la zona que carga ese ejercicio → el motivo, o null si se recupera
export function recuperaMal({ llegaMal = false, checkin = null, molestia = false, umbral = 2 } = {}) {
  if (llegaMal) return 'llega_mal';
  if (molestia) return 'molestia';
  if (checkin && ((n0(checkin.energia) != null && checkin.energia <= umbral) || (n0(checkin.recuperacion) != null && checkin.recuperacion <= umbral))) return 'checkin';
  return null;
}
// ¿Se salta «una serie menos»? ctx: { encendido, series, porTiempo, semanaDelPlan, otroDelMusculo (otro ejercicio de ese
// músculo ya va con una serie menos) } → null (se puede) o el motivo
export function seSaltaMenos(ctx = {}) {
  const c = ctx || {};
  if (c.encendido !== true) return 'apagado';
  if (c.porTiempo) return 'por_tiempo';
  if ((n0(c.series) ?? 0) <= VOL_ARBOL.minSeries) return 'dos_series';
  if (n0(c.semanaDelPlan) != null && c.semanaDelPlan <= VOL_ARBOL.sinMenosHasta) return 'primeras_semanas';
  if (c.otroDelMusculo) return 'otro_del_musculo';
  return null;
}
// estado: lo guardado de ese ejercicio ({ desde: lunes en que se quitó, series_antes }) | null; hoy: el lunes de la semana
// que se prepara; atascado: tres semanas igual (contando también las que llegó mal) y sin peldaño de la escalera en marcha;
// mal: el motivo de recuperaMal, o null
// → { estado: el que hay que guardar (null: nada o se acabó), accion: 'menos' (se quita esta semana) | 'sigue' (va con una
//     menos) | 'vuelve' (recupera su serie) | 'deja' (dijo que prefería dejarlo como está: sus series de siempre) | null,
//     series: las que le tocan esta semana | null, nuevo, fin }
export function pasoMenos({ estado = null, hoy, atascado = false, mal = null, ctx = {} } = {}) {
  const nada = { estado: null, accion: null, series: null, nuevo: false, fin: false };
  const antes = n0(estado?.series_antes);
  // (ya volvió: la semana en que vuelve se recuerda, para que su revisión lo cuente igual al volver a calcularla; después, nada)
  if (estado?.volvio) return String(estado.volvio).slice(0, 10) === String(hoy).slice(0, 10) && antes != null ? { estado: { ...estado }, accion: 'vuelve', series: antes, nuevo: true, fin: true } : nada;
  // («Prefiero dejarlo como está»: vuelve a sus series y no se le propone otra vez en doce semanas)
  if (estado?.no) return antes != null && semanasEntre(estado.no, hoy) < VOL_ARBOL.punto ? { estado: { ...estado }, accion: 'deja', series: antes, nuevo: false, fin: false } : nada;
  if (!estado || antes == null || !estado.desde) {
    if (!atascado || !mal || seSaltaMenos(ctx)) return nada;
    const s = n0(ctx.series);
    return { estado: { desde: hoy, series_antes: s }, accion: 'menos', series: s - 1, nuevo: true, fin: false };
  }
  if (String(estado.desde).slice(0, 10) === String(hoy).slice(0, 10)) return { estado: { ...estado }, accion: 'menos', series: antes - 1, nuevo: true, fin: false };
  if (semanasEntre(estado.desde, hoy) < VOL_ARBOL.dura) return { estado: { ...estado }, accion: 'sigue', series: antes - 1, nuevo: false, fin: false };
  // pasadas sus dos semanas: si ya se recupera, vuelve a sus series; si no, otras dos semanas y se vuelve a mirar
  if (!mal) return { estado: { volvio: hoy, series_antes: antes }, accion: 'vuelve', series: antes, nuevo: true, fin: true };
  return { estado: { ...estado, desde: hoy, veces: (n0(estado.veces) ?? 1) + 1 }, accion: 'sigue', series: antes - 1, nuevo: false, fin: false };
}

// Lo que se guarda cuando contesta «Prefiero dejarlo como está» a la tarjeta de una serie menos
export const dejarComoEsta = (estado, hoy) => ({ no: hoy, series_antes: n0(estado?.series_antes) });
export const DICHO_DEJAR = 'Hecho: lo dejo como estaba. Esta semana, añade tú esa serie en la sesión si quieres; la que viene vuelve sola.';
// Tras contestar a «¿lo haces igual cada semana?»
export const DICHO_SABE = 'Bien: entonces sigue como siempre. Si la semana que viene sigue igual, toca el siguiente paso.';

// ---------- 4. ¿Lo apunta? ----------
// hechas: las series apuntadas de ese ejercicio en la semana; pautadas: las que tenía. Le falta un tercio o más por apuntar
export const leFaltaApuntar = (hechas, pautadas) => n0(pautadas) > 0 && (n0(pautadas) - (n0(hechas) ?? 0)) / pautadas >= VOL_ARBOL.apuntaParte - 1e-9;

// ---------- 5. ¿Lo hace bien? ----------
// respuesta: lo guardado de ese ejercicio ({ si: true | false, fecha }) | null. Solo «Sí, siempre igual» salta el primer
// peldaño (bajar más despacio); «No siempre» o sin contestar, se hace
export const sabeHacerlo = (respuesta) => respuesta?.si === true;

// ---------- 6. Una serie más, por músculo ----------
// pautadas: las series de ese músculo esa semana (en bíceps y tríceps, las directas); maximo: el de su nivel; punto: lo
// guardado de ese músculo ({ desde: lunes en que la app encontró su punto }) | null; hoy
// → null (se puede) o el motivo
export function seSaltaMas({ pautadas = null, maximo = null, punto = null, hoy = null, lejos = false } = {}) {
  if (n0(pautadas) != null && n0(maximo) != null && pautadas + 1 > maximo) return 'maximo_nivel';
  if (punto?.desde && hoy && semanasEntre(punto.desde, hoy) < VOL_ARBOL.punto) return 'su_punto';
  if (lejos) return 'aprieta_antes';   // (volumen y esfuerzo, juntos) la mayoría de sus series se quedan lejos: primero, apretar
  return null;
}
// Si con más va peor: tras añadir la serie, pierde repeticiones o empieza a llegar mal
// marcaAntes y marcaAhora: { kg, reps } (la de cuando se añadió y la de la semana hecha)
export function vaPeor({ marcaAntes = null, marcaAhora = null, llegaMal = false } = {}) {
  if (llegaMal) return true;
  if (!marcaAntes || !marcaAhora) return false;
  return marcaAhora.kg < marcaAntes.kg - 1e-9 || (Math.abs(marcaAhora.kg - marcaAntes.kg) < 1e-9 && marcaAhora.reps < marcaAntes.reps);
}
// (volumen y esfuerzo, juntos) lejos y total: las series de la semana que se quedaron lejos y las que hizo
export const mayoriaLejos = (lejos, total) => n0(total) > 0 && (n0(lejos) ?? 0) / total > VOL_ARBOL.lejosParte;

// ---------- Las frases (aprobadas el 3/12/2026) ----------
export const BOTONES_VOLUMEN = ['Vale', 'Prefiero dejarlo como está'];
export const BOTONES_TECNICA = ['Sí, siempre igual', 'No siempre'];
export const LINEA_COME = 'También ayuda llegar a tu proteína y no quedarte corto de comida estos días.';
export const textoMenos = (ejercicio) => `Llevas tres semanas igual en ${minus(ejercicio)} y vienes llegando justo a tus sesiones. Estas dos semanas, una serie menos: primero recuperar.`;
export const textoVuelve = (ejercicio, n) => `Ya llegas mejor: ${minus(ejercicio)} vuelve a sus ${n} series.`;
export const textoApunta = (ejercicio) => `En ${minus(ejercicio)} te faltan series por apuntar. Apúntalas todas estas dos semanas y la app decide con datos.`;
export const preguntaTecnica = (ejercicio) => `Antes de añadir trabajo: ¿haces ${minus(ejercicio)} igual cada semana, con el mismo recorrido y sin impulso?`;
export const textoMas = (ejercicio, grupo) => `${mayus(ejercicio)} sigue igual y todo lo demás está en su sitio. Estas dos semanas, una serie más: es un poco más de trabajo para ${musculo(grupo)}.`;
export const textoPeor = (n) => `Con una serie más ibas peor. Vuelves a ${n}: por ahora, ese es tu punto.`;
// En su revisión de la semana (una línea)
export const LO_QUE_TOCA_VOLUMEN = { menos: 'una serie menos, para recuperar', vuelve: 'vuelve a sus series', apunta: 'apunta todas las series', peor: 'vuelve a sus series de antes' };
export const lineaVolumen = (nombre, ejercicio) => (LO_QUE_TOCA_VOLUMEN[nombre] ? `${mayus(ejercicio)}: esta semana, ${LO_QUE_TOCA_VOLUMEN[nombre]}.` : null);
// (FBE Equipo, lo lee el coach) «Ana: 60 % de sus series se quedan lejos. Antes que añadir series, subir el esfuerzo.»
export const textoLejosCoach = (atleta, pct) => `${atleta ? `${atleta}: ` : ''}${Math.round(pct)} % de sus series se quedan lejos. Antes que añadir series, subir el esfuerzo.`;
