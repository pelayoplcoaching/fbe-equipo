// Ajuste en vivo, serie a serie (como Juggernaut AI, Alpha Progression o la app de RP): si el RPE de una serie se va
// de lo pautado, la carga que se propone para la siguiente se corrige. Hoy la app solo ajusta de una sesión a otra (y
// las back-off desde la top); esto lo hace dentro del ejercicio, con reglas a la vista. Funciones puras, probadas en
// test/ajuste-vivo.test.mjs.
//
// La regla: con lo que hizo en la serie anterior (kilos, repeticiones y RPE) se estima su 1RM de hoy con la misma
// fórmula de la app (Epley sumando las repeticiones en reserva, e1rm de calculos.js), y se busca la carga que, con esas
// repeticiones, le deja en el RPE pautado (kgPara). Es lo que hace la tabla de RPE de RTS (Tuchscherer) y lo que
// recomiendan Helms y cols. (Strength Cond J 2016;38:42-49) para autorregular con el RPE basado en repeticiones en
// reserva: cada punto de RPE es una repetición, del orden de un 2–4 % de la carga.
//
// Cuándo NO se toca nada (se repite la serie anterior, como hasta ahora):
//   · la pauta no tiene esfuerzo objetivo (RPE o RIR) o la serie anterior no tiene RPE apuntado;
//   · el coach fijó los kilos de esa serie (carga pautada o kilos serie a serie): se respeta lo suyo;
//   · la diferencia es de menos de 1 punto (el RPE apuntado tiene medio punto de ruido, y subir medio por serie es normal);
//   · el cambio no llega a un salto del ejercicio (2,5 kg en barra, 2 en mancuernas, 2,5 o 5 en máquinas);
//   · fuera de 1–12 repeticiones (la estimación deja de valer) o sin carga (peso corporal).
// Como mucho un 10 % por serie, para que un RPE mal puesto no descoloque la serie siguiente. Subir solo si la
// progresión automática está activada para el atleta y no ha dicho que hoy llega flojo; bajar, siempre.
import { e1rm, incrementoCarga } from './calculos.js';

const coma = (x) => String(Math.round(Number(x) * 100) / 100).replace('.', ',');

export const MARGEN_RPE = 1;      // diferencia mínima (puntos de RPE) para ajustar
export const TOPE_CAMBIO = 0.10;  // como mucho un 10 % por serie

const numero = (v) => {
  if (v == null || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

// El RPE objetivo de una pauta: el RPE, o 10 − RIR
export function rpeObjetivo({ rpe = null, rir = null } = {}) {
  const r = numero(rpe);
  if (r != null) return r;
  const i = numero(rir);
  return i != null ? Math.max(0, Math.min(10, 10 - i)) : null;
}

// previa: la serie anterior hecha ({ kg, reps, rpe }); objetivo: { rpe, rir } de la serie que toca; reps: las
// repeticiones que se proponen para ella (las de la anterior, en su rango); nombre: el del ejercicio (para el salto);
// kgFijado: si el coach puso kilos a esa serie; subir: si se puede proponer más carga.
// Devuelve null (se repite la anterior) o { kg, reps, de, rpeHecho, rpeObjetivo, sentido: 'subir' | 'bajar' }.
export function ajusteEnVivo({ previa, objetivo = {}, reps = null, nombre = '', kgFijado = false, subir = true } = {}) {
  if (kgFijado || !previa) return null;
  const kg = numero(previa.kg), hechas = numero(previa.reps), rpeHecho = numero(previa.rpe);
  const obj = rpeObjetivo(objetivo);
  if (!(kg > 0) || !(hechas >= 1 && hechas <= 12) || rpeHecho == null || rpeHecho < 5 || obj == null) return null;
  const dif = rpeHecho - obj;
  if (Math.abs(dif) < MARGEN_RPE - 1e-9) return null;
  if (dif < 0 && !subir) return null;
  const r = Math.round(numero(reps) ?? hechas);
  if (!(r >= 1 && r <= 12)) return null;
  const uno = e1rm({ kg, reps: hechas, rpe: rpeHecho });
  if (!uno) return null;
  // la carga que le deja en el RPE objetivo con esas repeticiones (sin redondear) y su tope
  const total = r + (10 - obj);
  let bruto = total <= 1 ? uno : uno / (1 + total / 30);
  bruto = Math.min(kg * (1 + TOPE_CAMBIO), Math.max(kg * (1 - TOPE_CAMBIO), bruto));
  const paso = incrementoCarga(nombre, kg);
  let nuevo = Math.round(bruto / paso) * paso;
  // el tope manda también tras redondear
  if (nuevo > kg * (1 + TOPE_CAMBIO) + 1e-9) nuevo -= paso;
  if (nuevo < kg * (1 - TOPE_CAMBIO) - 1e-9) nuevo += paso;
  nuevo = Math.round(nuevo * 100) / 100;
  if (!(nuevo > 0) || Math.abs(nuevo - kg) < 1e-9) return null;
  // nunca al revés de lo que pide el RPE
  if ((dif > 0 && nuevo > kg) || (dif < 0 && nuevo < kg)) return null;
  // (cómo lo pautó el coach, para decirlo igual: «RPE 8» o «RIR 2»)
  const pauta = numero(objetivo.rpe) != null ? `RPE ${coma(obj)}` : `RIR ${coma(numero(objetivo.rir))}`;
  return { kg: nuevo, reps: r, de: kg, rpeHecho, rpeObjetivo: obj, pauta, sentido: nuevo < kg ? 'bajar' : 'subir' };
}

// (FBE Esencial, v0.259, D6 de «claude/motores-siguientes-reglas.md», Zourdos 2016; P: 'primera_serie') Con lo que le sobró
// en la primera serie, para el resto de series de ese ejercicio: con 2 o más repeticiones en reserva de más que las
// pautadas, sube un poco (un salto del ejercicio); con menos de las pautadas, baja un poco (un 2,5-5 %, al menos un salto).
// Con lo justo o 1 de más, como está. Solo con el esfuerzo pautado (RPE o RIR) y el de la primera serie apuntado, con kilos.
// primera: { kg, reps, rpe }; objetivo: { rpe, rir }; reps: las que se proponen para la siguiente.
// Devuelve null (como está) o { kg, reps, de, rpeHecho, rpeObjetivo, pauta, sentido, primera: true }.
export const PRIMERA_SERIE = { subeDesde: 2, bajaMin: 0.025, bajaMax: 0.05 };
export function ajustePrimeraSerie({ primera, objetivo = {}, reps = null, nombre = '' } = {}) {
  const kg = numero(primera?.kg), rpeHecho = numero(primera?.rpe);
  const obj = rpeObjetivo(objetivo);
  if (!(kg > 0) || rpeHecho == null || rpeHecho < 5 || obj == null) return null;
  const sobran = obj - rpeHecho;   // repeticiones en reserva de más (+) o de menos (-) frente a lo pautado
  const paso = incrementoCarga(nombre, kg);
  let nuevo;
  if (sobran >= PRIMERA_SERIE.subeDesde) nuevo = kg + paso;
  else if (sobran < 0) {
    // un 2,5 % redondeado a saltos, al menos uno; si un salto pasa del 5 %, uno solo
    const saltos = Math.max(1, Math.ceil((kg * PRIMERA_SERIE.bajaMin) / paso - 1e-9));
    nuevo = kg - (saltos * paso > kg * PRIMERA_SERIE.bajaMax + 1e-9 ? paso : saltos * paso);
  } else return null;
  nuevo = Math.round(nuevo * 100) / 100;
  if (!(nuevo > 0) || Math.abs(nuevo - kg) < 1e-9) return null;
  const r = Math.round(numero(reps) ?? numero(primera.reps) ?? 0) || null;
  const pauta = numero(objetivo.rpe) != null ? `RPE ${coma(obj)}` : `RIR ${coma(numero(objetivo.rir))}`;
  return { kg: nuevo, reps: r, de: kg, rpeHecho, rpeObjetivo: obj, pauta, sentido: nuevo < kg ? 'bajar' : 'subir', primera: true };
}

// ---------- (3/12/2026, capítulo de carga y repeticiones; aprobado por Pelayo a las 21:52) ----------
// Tres casos que el ajuste de arriba dejaba sin respuesta. Los tres, como él: nunca si el coach fijó los kilos de esa serie,
// nunca sin carga y nunca en los ejercicios por tiempo. Y con cargas ligeras, donde un salto pesa más de un 10 % (una
// mancuerna de 8 kg), no se toca el peso: ahí se corrige con repeticiones, como hace el motor entre semanas.
export const CARGA = { largaDesde: 13, largaHasta: 30, largaPct: 0.05, cortoPor: 2, cortoMin: 0.05, cortoMax: 0.10, cortoRpe: 9, ligeroDesde: 31 };
const cabe = (kg, paso) => paso <= kg * TOPE_CAMBIO + 1e-9;
const forma = (a, objetivo) => {
  const obj = rpeObjetivo(objetivo);
  return { ...a, rpeObjetivo: obj, pauta: obj == null ? null : numero(objetivo.rpe) != null ? `RPE ${coma(obj)}` : `RIR ${coma(numero(objetivo.rir))}` };
};

// (punto 3) Series largas, de 13 a 30 repeticiones, donde la fórmula deja de valer: con 1 punto o más por encima de lo
// pautado, un 5 % menos (al menos un salto); con 1 punto o más por debajo, un salto más (si se puede subir).
export function ajusteLargo({ previa, objetivo = {}, reps = null, nombre = '', kgFijado = false, subir = true, porTiempo = false } = {}) {
  if (kgFijado || porTiempo || !previa) return null;
  const kg = numero(previa.kg), hechas = numero(previa.reps), rpeHecho = numero(previa.rpe), obj = rpeObjetivo(objetivo);
  if (!(kg > 0) || !(hechas >= CARGA.largaDesde && hechas <= CARGA.largaHasta) || rpeHecho == null || rpeHecho < 5 || obj == null) return null;
  const dif = rpeHecho - obj;
  if (Math.abs(dif) < MARGEN_RPE - 1e-9 || (dif < 0 && !subir)) return null;
  const paso = incrementoCarga(nombre, kg);
  if (!cabe(kg, paso)) return null;
  const saltos = dif > 0 ? Math.max(1, Math.round((kg * CARGA.largaPct) / paso)) : 1;
  const nuevo = Math.round((dif > 0 ? kg - saltos * paso : kg + paso) * 100) / 100;
  if (!(nuevo > 0) || nuevo < kg * (1 - TOPE_CAMBIO) - 1e-9) return null;
  return forma({ kg: nuevo, reps: Math.round(numero(reps) ?? hechas), de: kg, rpeHecho, sentido: dif > 0 ? 'bajar' : 'subir' }, objetivo);
}

// (punto 4) Se quedó 2 o más repeticiones por debajo del mínimo (y no porque parase pronto: sin esfuerzo apuntado o a RPE 9
// o más): entre un 5 y un 10 % menos para la siguiente, y más descanso. minimo: el suelo del rango (o las de esa serie).
export function ajusteCorto({ previa, minimo = null, objetivo = {}, nombre = '', kgFijado = false, porTiempo = false } = {}) {
  if (kgFijado || porTiempo || !previa) return null;
  const kg = numero(previa.kg), hechas = numero(previa.reps), rpeHecho = numero(previa.rpe), min = numero(minimo);
  if (!(kg > 0) || !(hechas >= 1) || min == null || min - hechas < CARGA.cortoPor) return null;
  if (rpeHecho != null && rpeHecho < CARGA.cortoRpe) return null;
  const paso = incrementoCarga(nombre, kg);
  // el múltiplo del salto entre un 5 y un 10 % menos más cercano a la mitad (7,5 %); si no hay ninguno, un salto si cabe
  let nuevo = Math.round((kg * (1 - (CARGA.cortoMin + CARGA.cortoMax) / 2)) / paso) * paso;
  if (nuevo > kg * (1 - CARGA.cortoMin) + 1e-9) nuevo -= paso;
  if (nuevo < kg * (1 - CARGA.cortoMax) - 1e-9) nuevo += paso;
  if (nuevo >= kg - 1e-9) nuevo = kg - paso;
  nuevo = Math.round(nuevo * 100) / 100;
  if (!(nuevo > 0) || nuevo < kg * (1 - CARGA.cortoMax) - 1e-9) return null;
  return forma({ kg: nuevo, reps: Math.round(min), de: kg, rpeHecho, sentido: 'bajar', corto: Math.round(min - hechas) }, objetivo);
}

// (punto 5) Más de 30 repeticiones: ese peso se ha quedado corto. Sube un 10 % (al menos un salto) y vuelve al rango.
export function ajusteLigero({ previa, reps = null, objetivo = {}, nombre = '', kgFijado = false, subir = true, porTiempo = false } = {}) {
  if (kgFijado || porTiempo || !subir || !previa) return null;
  const kg = numero(previa.kg), hechas = numero(previa.reps);
  if (!(kg > 0) || !(hechas >= CARGA.ligeroDesde)) return null;
  const paso = incrementoCarga(nombre, kg);
  const nuevo = Math.round((kg + Math.max(1, Math.floor((kg * TOPE_CAMBIO) / paso + 1e-9)) * paso) * 100) / 100;
  const r = Math.round(numero(reps) ?? 0) || null;
  return forma({ kg: nuevo, reps: r && r < CARGA.ligeroDesde ? r : null, de: kg, rpeHecho: numero(previa.rpe), sentido: 'subir', ligero: true }, objetivo);
}

// Los tres, en su orden (lo que no resolvió el ajuste de siempre). kgFijadoCoach: si esos kilos los puso un coach; en FBE
// Esencial los pone la app, y ahí quedarse corto o pasar de 30 sí corrigen el peso (las series largas, como el ajuste de siempre)
export const ajusteCarga = (o = {}) => {
  const coach = o.kgFijadoCoach ?? o.kgFijado ?? false;
  return ajusteLigero({ ...o, kgFijado: coach }) || ajusteLargo(o) || ajusteCorto({ ...o, kgFijado: coach });
};
// Una serie de más de 30 repeticiones no cuenta para el volumen de la semana (salvo las que van por tiempo)
export const demasiadoLigera = (serie, { porTiempo = false } = {}) => !porTiempo && Number(serie?.reps) >= CARGA.ligeroDesde;

// Las repeticiones que se proponen para la serie siguiente: las de la anterior, dentro del rango pautado
export function repsSiguiente(previaReps, { reps_min = null, reps_max = null } = {}) {
  const r = numero(previaReps);
  if (r == null) return numero(reps_max) ?? numero(reps_min);
  const lo = numero(reps_min), hi = numero(reps_max);
  if (hi != null && r > hi) return hi;
  if (lo != null && r < lo) return lo;
  return r;
}

// «Tu serie anterior fue RPE 9,5 (pautado RPE 8): baja a 77,5 kg» (kg con su unidad, ya formateados por quien llama si van en libras)
export function textoAjuste(a, carga = null) {
  if (!a) return '';
  const destino = carga ?? `${coma(a.kg)} kg`;
  // (capítulo de carga) quedarse corto y el peso que se ha quedado ligero
  if (a.corto) return `Te has quedado ${a.corto} por debajo de tu rango: baja a ${destino} en la siguiente y date entre 3 y 5 minutos`;
  if (a.ligero) return `Más de 30 repeticiones: este peso se te ha quedado corto. Sube a ${destino} y vuelve a tu rango`;
  // (D6) la de la primera serie: cuántas le sobraron frente a lo pautado
  if (a.primera) {
    const dif = Math.round((a.rpeObjetivo - a.rpeHecho) * 10) / 10;
    return `En tu primera serie te ${dif > 0 ? `sobraron ${coma(dif)} repeticiones más` : 'sobraron menos repeticiones'} de las pautadas (${a.pauta || `RPE ${coma(a.rpeObjetivo)}`}): ${a.sentido === 'bajar' ? 'baja' : 'sube'} a ${destino} el resto de series`;
  }
  return `Tu serie anterior fue RPE ${coma(a.rpeHecho)} (pautado ${a.pauta || `RPE ${coma(a.rpeObjetivo)}`}): ${a.sentido === 'bajar' ? 'baja' : 'sube'} a ${destino}`;
}
