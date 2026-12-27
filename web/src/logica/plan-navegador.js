// (27/12/2026, las seis mejoras de FBE Esencial, 2) «Tu plan antes de reservar», en el navegador. En la app de iPhone ya se ve
// el plan antes de pagar (logica/esencial-llegada.js, 16/12/2026); quien reserva en la web, no. Con «?miplan» en la dirección
// salen las mismas cuatro preguntas (nada de salud) y la misma rutina, y el botón lleva a la página de FBE Esencial. Lo que
// contesta se queda en su navegador; si reserva y activa su cuenta ahí mismo, pasa a su cuestionario (ya lo hacía Hoy).
// Encendido el 27/12/2026 (Pelayo, formulario de las seis mejoras: 5a, «antes del 3 de enero», y 6a, la frase de privacidad).
// Solo se llega con el enlace, que se pone en su web desde la otra conversación. En la demo, «?demo=esencial&miplan».
import { TANDA_ESENCIAL } from './esencial-alta.js';

export const PLAN_EN_NAVEGADOR = true;
export const URL_ESENCIAL = 'https://fuerzabasadaenevidencia.com/esencial';
export function pidePlan(busqueda, { demo = false, app = false } = {}) {
  if (app || !(PLAN_EN_NAVEGADOR || demo)) return false;
  try { return new URLSearchParams(busqueda || '').has('miplan'); } catch { return false; }
}
// Las tandas de la web y entre qué días se reserva cada una: solo entonces se dice su lunes (fuera de esas fechas no hay plazas,
// y una fecha que no se sabe no se pone). La de marzo, prevista (Pelayo, 27/12/2026, 16:39: «empieza el lunes 1 de marzo»; las
// fechas de reservar se repasan el 18/2). En el iPhone no hay tandas: se empieza el lunes siguiente a la compra.
export const TANDAS_WEB = [
  { inicio: TANDA_ESENCIAL, desde: '2026-12-15', hasta: '2027-01-10' },
  { inicio: '2027-03-01', desde: '2027-02-20', hasta: '2027-02-28' },
];
export const inicioEnWeb = (hoy) => TANDAS_WEB.find((t) => /^\d{4}-\d{2}-\d{2}$/.test(hoy || '') && hoy >= t.desde && hoy <= t.hasta)?.inicio || null;
export const TEXTO_GUARDADO = 'Tu plan se queda guardado en este navegador. Si reservas y activas tu cuenta desde aquí, tu cuestionario saldrá casi hecho.';
