// (142, 19/12/2026) El amigo invisible de ánimos: lo puro. Las frases (las mismas, en el mismo orden, que
// fbe_privado.comunidad_amigo_frase de la migración 142: el número es lo que se guarda) y las fechas de la tarjeta.
import { sumarDias } from './fechas.js';

export const FRASES_AMIGO = [
  '¡A por la sesión de hoy! 💪',
  'Se nota tu constancia.',
  'Esta semana la vas a bordar.',
  'Un día más sumando: ¡bien!',
  'Tu esfuerzo anima al equipo.',
  'Descansa bien, que mañana toca.',
  '¡Vamos, que tú puedes!',
  'Qué bien verte por aquí.',
];
// (20/12/2026) Oculto hasta el año que viene. Pelayo: «Este año ya vamos tarde, pero era una buena idea que no quiero perder
// para el año que viene. Así que puedes dejarla por ahí oculta.» Todo sigue en la app y en la base (migración 142); solo no se
// enseña la tarjeta, ni al coach ni a los atletas. Para encenderlo, true (y una frase en las novedades de esa versión).
export const AMIGO_INVISIBLE_VISIBLE = false;
// En la demo, para las pruebas: con «fbe-prueba-amigo-invisible» = '1' en el navegador, se enseña igual
export function amigoInvisibleVisible() {
  if (AMIGO_INVISIBLE_VISIBLE) return true;
  try { return /[?&]demo\b/.test(globalThis.location?.search || '') && globalThis.localStorage?.getItem('fbe-prueba-amigo-invisible') === '1'; } catch { return false; }
}
export const MAX_ANIMOS_DIA = 3;
export const MIN_PERSONAS_AMIGO = 3;

// El lunes que viene (o el de dentro de una semana si hoy es lunes): el día que se propone para empezar
export function proximoLunes(hoy) {
  const d = new Date(`${hoy}T12:00:00Z`);
  const dow = (d.getUTCDay() + 6) % 7; // 0 = lunes
  return sumarDias(hoy, 7 - dow);
}
// ¿Vale ese día para empezar? Entre mañana y dentro de 30 días (como la base)
export const empiezaValido = (hoy, dia) => !!dia && dia >= sumarDias(hoy, 1) && dia <= sumarDias(hoy, 30);
// «del lunes 21 al domingo 27 de diciembre»
export function textoSemanaAmigo(empieza, acaba, fmt) {
  return `del ${fmt(empieza)} al ${fmt(acaba)}`;
}
// Cuántos ánimos le quedan hoy
export const quedanHoy = (a) => Math.max(0, MAX_ANIMOS_DIA - (a?.mandados_hoy || 0));
