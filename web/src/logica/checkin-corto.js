// El check-in corto (2/1/2027, aprobado por Pelayo: «Ponte con 1,2,3 y 4»): al acabar la última sesión de la semana, tres toques
// (energía, recuperación y molestias) y una nota si quiere. Es lo que usa «Programar según FBE» y lo que la app no sabe ya
// por otro lado: el sueño y cómo llega lo dice antes de cada sesión, el peso se apunta aparte y lo demás cambia despacio. El
// completo, una vez al mes. Solo FBE Equipo: FBE Esencial tiene el suyo (esencial-checkin.js). Todo puro.
import { hoyISO, semanaCheckin, sumarDias } from './fechas.js';
import { pregunta } from './preguntas.js';

// Los pasos del check-in que se preguntan en el corto (los ids de Checkin.jsx); las preguntas de su coach («p-…») van siempre
export const PASOS_CORTO = ['energia', 'recuperacion', 'molestias', 'notas'];
export const esPasoCorto = (id) => PASOS_CORTO.includes(id) || String(id).startsWith('p-');
export const SEMANAS_COMPLETO = 4;

// ¿Ese check-in es de los completos? El corto no pregunta ni el sueño ni la motivación
export const esCompleto = (c) => !!c && (c.horas_sueno != null || c.motivacion != null);

// ¿Tiene sentido el corto para este atleta? Con «Descanso y motivación» entre sus apartados (sin él, el suyo ya es corto)
export const cabeCorto = (apartados) => pregunta({ checkin_apartados: apartados ?? null }, 'descanso');

// ¿Toca el completo en la semana `lunes`? Cuando ninguna de las tres anteriores lo tiene. recientes: sus check-ins
export function tocaCompleto(recientes, lunes) {
  const desde = sumarDias(lunes, -7 * (SEMANAS_COMPLETO - 1));
  return !(recientes || []).some((c) => c.semana_inicio >= desde && c.semana_inicio < lunes && esCompleto(c));
}

// Al acabar una sesión, ¿se le pregunta? sigue: lo que dice siguienteTras (null si su semana no tiene más, { ultima } si era la
// última, o la siguiente). → el lunes de la semana de la que se pregunta, o null
// · El lunes, la semana que acaba de terminar (como en toda la app), si no la envió.
// · Los demás días, esta semana: si era la última sesión o si ya es domingo.
export function semanaDelCorto({ hoy = hoyISO(), sigue = null, conSemana = true } = {}) {
  const dia = new Date(`${hoy}T12:00:00`).getDay();   // 0, domingo; 1, lunes
  return dia === 0 || dia === 1 || (conSemana && (!sigue || sigue.ultima)) ? semanaCheckin(hoy) : null;
}

// Lo que se manda: { energia, recuperacion, notas }; con las que ya hubiera en esa semana, sin pisarlas
export function datosCorto({ energia = null, recuperacion = null, notas = '' }, previo = null) {
  const t = String(notas || '').trim();
  return { ...(previo || {}), energia, recuperacion, notas: t || previo?.notas || null };
}
// «Hacerlo ahora», desde el resumen de la sesión: al abrir Check-in, el completo desde la primera pregunta (una sola vez)
const PIDE = 'fbe-checkin-completo';
export const pedirCompleto = () => { try { sessionStorage.setItem(PIDE, '1'); } catch { /* sin sitio: se abre en el repaso */ } };
export function pidioCompleto() { try { const x = sessionStorage.getItem(PIDE) === '1'; if (x) sessionStorage.removeItem(PIDE); return x; } catch { return false; } }
export const listoCorto = ({ energia, recuperacion, molesta }) => energia != null && recuperacion != null && molesta != null;
