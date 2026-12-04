// (4/12/2026, capítulo de nutrición, cardio y suplementos, punto 5, decisión C; frases aprobadas por Pelayo a las 11:08) Los
// días de más en un plan para perder grasa: uno o dos días por semana a mantenimiento y el resto, lo justo por debajo para que
// la media de la semana no cambie, sin pasar nunca de los suelos (1.500 kcal en mujeres, 1.800 en hombres, y nunca más de un
// 25 % por debajo del mantenimiento). El extra va en hidratos. Lo elegido se recuerda en el árbol (123, clave
// 'comida:dias_mas', { dias: [1-7] }): no cambia el plan guardado, solo cómo se reparte cada día. Nunca a quien tiene
// antecedente de trastorno de la conducta alimentaria. Lógica pura.
export const CLAVE_DIAS_MAS = 'comida:dias_mas';
export const DIAS_SEMANA = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
export const DIAS_MAS_DE_SERIE = { 1: [6], 2: [6, 7] };   // (de entrada, el sábado; con dos, el fin de semana)
export const SUELO = { mujer: 1500, hombre: 1800, deficit: 0.75 };
export const OFERTA_DIAS_MAS = '¿Te vendría bien un respiro? Puedes comer más uno o dos días por semana y algo menos el resto. La media de la semana no cambia.';
export const BOTONES_DIAS_MAS = ['Un día', 'Dos días', 'Seguir igual'];
export const NO_CABE = 'Con tu plan no hay sitio para días de más sin bajar demasiado el resto.';
const fmt = (v) => Math.round(v).toLocaleString('es-ES');
const listaDias = (dias) => { const n = dias.map((d) => DIAS_SEMANA[d - 1]); return n.length > 1 ? `${n.slice(0, -1).join(', ')} y ${n.at(-1).toLowerCase()}` : n[0]; };
// «Sábado y domingo, 2.300 kcal; el resto de días, 1.900. La media sigue siendo 2.000.»
export const textoDiasMas = (r) => `${listaDias(r.dias)}, ${fmt(r.kcalMas)} kcal; el resto de días, ${fmt(r.kcalResto)}. La media sigue siendo ${fmt(r.kcal)}.`;

// ¿Se puede ofrecer con este plan? (perder grasa, con su mantenimiento, sin días de descanso distintos y contando kcal)
export const planConDiasMas = (plan) => !!plan && plan.fase === 'perder' && Number(plan.mantenimiento) > 0 && Number(plan.kcal) > 0 && plan.kcal_descanso == null && plan.modo !== 'sin_contar';

// plan: { kcal, carbos_g, mantenimiento }; dias: [1-7] (uno o dos); sexo: 'mujer' | 'hombre' | null (sin saberlo, el suelo
// más alto) → { dias, kcal (la media, la del plan), kcalMas, kcalResto, carbosMas, carbosResto } | null (no cabe)
export function repartoDiasMas(plan, dias = [], sexo = null) {
  if (!planConDiasMas(plan)) return null;
  const ds = [...new Set((dias || []).map(Number))].filter((d) => d >= 1 && d <= 7).sort((a, b) => a - b);
  const n = ds.length;
  if (n < 1 || n > 2) return null;
  const kcal = Number(plan.kcal), mant = Number(plan.mantenimiento);
  if (mant <= kcal) return null;
  const kcalMas = Math.round(mant / 10) * 10;
  const kcalResto = Math.round((7 * kcal - n * kcalMas) / (7 - n) / 10) * 10;
  const suelo = Math.max(sexo === 'mujer' ? SUELO.mujer : SUELO.hombre, Math.ceil((SUELO.deficit * mant) / 10) * 10);
  if (kcalResto < suelo) return null;
  const c = plan.carbos_g != null ? Number(plan.carbos_g) : null;
  return {
    dias: ds, kcal, kcalMas, kcalResto,
    carbosMas: c == null ? null : Math.round(c + (kcalMas - kcal) / 4),
    carbosResto: c == null ? null : Math.max(0, Math.round(c - (kcal - kcalResto) / 4)),
  };
}
// Los planes con su reparto (para los que se puede); eleccion: { dias } | null
export function conDiasMas(planes = [], eleccion = null, sexo = null) {
  if (!eleccion?.dias?.length) return planes;
  return (planes || []).map((p) => { const r = repartoDiasMas(p, eleccion.dias, sexo); return r ? { ...p, dias_mas: r } : p; });
}
// El día de la semana de una fecha (1 = lunes … 7 = domingo)
export const diaSemana = (f) => ((new Date(Date.parse(`${String(f).slice(0, 10)}T12:00:00Z`)).getUTCDay() + 6) % 7) + 1;
