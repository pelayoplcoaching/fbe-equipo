// (4/12/2026, capítulo de distribución y frecuencia, punto 6, decisión C) La sesión que se quedó sin hacer la semana
// pasada: esta semana, la app propone empezar por ella. Lógica pura: Hoy la enseña y, si acepta, se le pone hoy como día
// previsto (el plan de la semana de siempre decide lo demás).
//  · Solo si se saltó una, de tres o más: con media semana sin hacer manda lo de la constancia.
//  · No con la semana ya empezada, ni en un día de descanso de su plan, ni si ya es la que tocaba.
//  · No en quien va por microciclos (sus días se cuentan aparte) ni tras una semana en pausa.
import { queToca, diaPrevistoValido } from './plan.js';

export const MIN_SESIONES_SALTADA = 3;
const igual = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

// semanas: las de su programa ({ id, bloque_id, numero, esencial_cierre }); sesiones: { semana_id: [sesión] }, en su orden;
// actual: la semana en curso; cuenta: (sesión) => bool, las que cuentan (las de fuerza: las carreras van por su lado).
// Devuelve null o { saltada (la de la semana pasada), esta (su igual de esta semana), primera (la que tocaba hoy) }.
export function sesionSaltada({ semanas = [], sesiones = {}, actual = null, hoy, microciclos = false, cuenta = () => true } = {}) {
  if (!actual?.id || !hoy || microciclos) return null;
  const previa = semanas.find((w) => w.id !== actual.id && w.bloque_id === actual.bloque_id && Number(w.numero) === Number(actual.numero) - 1);
  if (!previa || previa.esencial_cierre === 'pausa') return null;
  const antes = (sesiones[previa.id] || []).filter(cuenta);
  const estas = (sesiones[actual.id] || []).filter(cuenta);
  if (antes.length < MIN_SESIONES_SALTADA || estas.some((s) => s.completada)) return null;
  const faltan = antes.filter((s) => !s.completada);
  if (faltan.length !== 1) return null;
  const saltada = faltan[0];
  const i = antes.indexOf(saltada);
  const esta = estas[i] && igual(estas[i].nombre, saltada.nombre) ? estas[i] : estas.find((s) => igual(s.nombre, saltada.nombre)) || null;
  if (!esta) return null;
  const toca = queToca(estas, actual, hoy);
  if (toca.descanso || !toca.siguiente || toca.siguiente.id === esta.id) return null;
  return { saltada, esta, primera: toca.siguiente };
}

export const textoSaltada = (x) => `La semana pasada se te quedó ${x.esta.nombre} sin hacer. Hoy puedes empezar por ella.`;
export const BOTON_SALTADA = 'Empezar por ella';
export const BOTON_LA_DE_HOY = 'Hacer la de hoy';

// Los cambios de día previsto para empezar por ella: [{ id, dia_previsto }]. Ella, hoy; y si la que tocaba estaba
// prevista para hoy, pasa al día que tenía ella (si era un día que aún no ha pasado) o se queda sin día.
export function cambiosSaltada({ esta, primera }, semana, hoy) {
  const cambios = [{ id: esta.id, dia_previsto: hoy }];
  if (diaPrevistoValido(primera, semana) === hoy) {
    const suyo = diaPrevistoValido(esta, semana);
    cambios.push({ id: primera.id, dia_previsto: suyo && suyo > hoy ? suyo : null });
  }
  return cambios;
}
