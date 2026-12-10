// (9/12/2026, nutricion, tanda 4: FBE Esencial; regla R17 de «claude/nutricion-motor-reglas.md») La pausa de dieta: tras 12
// semanas seguidas con un plan para perder grasa, la app ofrece 2 semanas comiendo a mantenimiento, y se puede rechazar. Lo
// elegido se recuerda en el arbol (123, clave 'comida:pausa'): { desde, hasta } si la hace, { no: fecha } si dice que no. No
// cambia el plan guardado: mientras dura, lo que toca cada dia es su mantenimiento (el extra, en hidratos), y al acabar vuelve
// solo a su plan. Tras decir que no, se vuelve a ofrecer a las 4 semanas. Tras una pausa, la cuenta de las 12 semanas empieza
// de nuevo. Nunca a quien tiene antecedente de trastorno de la conducta alimentaria (su plan ya es de mantenimiento).
// Logica pura.
import { sumarDias, diasEntre } from './fechas.js';
import { semanasEnDeficit, PAUSA_TRAS_SEMANAS, PAUSA_SEMANAS } from './nutricion-motor.js';

export const CLAVE_PAUSA = 'comida:pausa';
export const REOFRECER_DIAS = 28;
export const OFERTA_PAUSA = 'Llevas 12 semanas seguidas perdiendo grasa. Te propongo una pausa: dos semanas comiendo lo que gastas, para descansar de la dieta. Después vuelves a tu plan.';
export const BOTONES_PAUSA = ['Hacer la pausa', 'Ahora no'];
const fmt = (v) => Math.round(v).toLocaleString('es-ES');

// ¿Se puede hacer una pausa con este plan? (perder grasa, contando kcal, con su mantenimiento por encima)
export const planConPausa = (plan) => !!plan && plan.fase === 'perder' && plan.modo !== 'sin_contar' && Number(plan.kcal) > 0 && Number(plan.mantenimiento) > Number(plan.kcal);
// Lo que toca cada dia de la pausa: { kcal, carbos } (su mantenimiento, de 10 en 10; la diferencia, en hidratos)
export function cifrasPausa(plan) {
  if (!planConPausa(plan)) return null;
  const kcal = Math.round(Number(plan.mantenimiento) / 10) * 10;
  return { kcal, carbos: plan.carbos_g == null ? null : Math.round(Number(plan.carbos_g) + (kcal - Number(plan.kcal)) / 4) };
}
// La pausa que empieza hoy: { desde, hasta } (14 dias, los dos incluidos)
export const pausaDesde = (hoy) => ({ desde: hoy, hasta: sumarDias(hoy, PAUSA_SEMANAS * 7 - 1) });
export const esPausa = (e) => !!e && /^\d{4}-\d{2}-\d{2}$/.test(String(e.desde || '')) && /^\d{4}-\d{2}-\d{2}$/.test(String(e.hasta || '')) && e.desde <= e.hasta;
export const enPausa = (e, fecha) => esPausa(e) && e.desde <= fecha && fecha <= e.hasta;
// Los dias que le quedan (contando hoy), o 0
export const diasDePausa = (e, hoy) => (enPausa(e, hoy) ? diasEntre(hoy, e.hasta) + 1 : 0);

// Semanas seguidas en deficit, contando desde que acabo su ultima pausa (si la hizo)
export function semanasSinPausa(planes = [], estado = null, hoy) {
  const s = semanasEnDeficit(planes, hoy);
  if (!esPausa(estado) || estado.hasta >= hoy) return esPausa(estado) && estado.hasta >= hoy ? 0 : s;
  return Math.min(s, Math.floor(diasEntre(estado.hasta, hoy) / 7));
}
// ¿Se la ofrecemos hoy? (plan vigente para perder, 12 semanas seguidas, sin pausa en marcha y sin un «ahora no» reciente)
export function ofrecerPausa({ plan = null, planes = [], estado = null, hoy, tca = false } = {}) {
  if (tca || !planConPausa(plan) || enPausa(estado, hoy)) return false;
  if (estado?.no && diasEntre(estado.no, hoy) < REOFRECER_DIAS) return false;
  return semanasSinPausa(planes, estado, hoy) >= PAUSA_TRAS_SEMANAS;
}
// Los planes con su pausa a cuestas (para que objetivoDelDia sepa que dias son de pausa)
// (hoy: para marcarla «activa», que es lo que mira quien pregunta por el plan sin decir de que dia)
export function conPausa(planes = [], estado = null, hoy = null) {
  if (!esPausa(estado)) return planes;
  return (planes || []).map((p) => { const c = cifrasPausa(p); return c ? { ...p, pausa: { desde: estado.desde, hasta: estado.hasta, activa: !!hoy && enPausa(estado, hoy), ...c } } : p; });
}
// «Pausa de dieta hasta el domingo 20: 2.300 kcal al día. Después vuelves a tus 1.900.»
export const textoPausa = (plan, hastaTexto) => `Pausa de dieta hasta el ${hastaTexto}: ${fmt(plan.pausa.kcal)} kcal al día. Después vuelves a tus ${fmt(plan.kcal)}.`;
// ¿Hubo pausa en los ultimos `dias` dias? (la revision de cada 4 semanas no baja las kcal por el peso de esas semanas)
export const pausaReciente = (estado, hoy, dias = 28) => esPausa(estado) && estado.desde <= hoy && diasEntre(estado.hasta, hoy) < dias;
