// (9/12/2026, nutricion, tanda 5: para el coach) La nutricion del equipo en una pantalla: de cada atleta que lleva la
// nutricion con su coach, su plan, cuanto apunta, como va frente a su objetivo, si se pesa y si pide cambiar alguna
// receta; delante, quien necesita algo. Sin umbrales nuevos: «apunta poco» es menos de 3 dias de 7 (el aviso de siempre,
// avisosNutricion) y «no se pesa», mas de 10 dias sin peso (el de su tendencia, estadoPeso). Funciones puras, probadas
// en test/nutricion-coach.test.mjs.
import { planVigente, objetivoDelDia, NOMBRE_FASE, fmtKcal } from './nutricion.js';
import { sumarDias, diasEntre } from './fechas.js';

export const DIAS_POCO = 3;        // menos dias apuntados de 7 que estos: apunta poco (como avisosNutricion)
export const DIAS_SIN_PESO = 10;   // mas dias sin pesarse que estos: no se pesa (como estadoPeso)
export const ESTADOS_NUTRI = ['sin_plan', 'cambio', 'poco', 'sin_peso', 'bien'];
export const NOMBRE_ESTADO_NUTRI = { sin_plan: 'Sin plan', cambio: 'Pide un cambio', poco: 'Apunta poco', sin_peso: 'No se pesa', bien: 'Al día' };

const media = (xs) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);
const unicos = (xs) => [...new Set(xs)];

// Lo de un atleta: { plan, objetivo, dias7, kcalMedia, proteinaMedia, cumplidos, pesadas7, ultimoPeso, diasSinPeso, cambios, estado }
//   planes: sus planes_nutricion; registros: sus registros_nutricion de los ultimos 14 dias; pesos: los de las ultimas
//   4 semanas; cambios: cuantas recetas ha pedido cambiar
export function filaNutricion({ planes = [], registros = [], pesos = [], cambios = 0 } = {}, hoy) {
  const plan = planVigente(planes, hoy);
  const objetivo = plan ? objetivoDelDia(plan, true, hoy) : null;
  const r7 = registros.filter((r) => r.fecha > sumarDias(hoy, -7) && r.fecha <= hoy);
  const dias7 = unicos(r7.map((r) => r.fecha)).length;
  const conKcal = r7.filter((r) => r.kcal != null && Number(r.kcal) > 0);
  const conProt = r7.filter((r) => r.proteina_g != null && Number(r.proteina_g) > 0);
  const kcalMedia = conKcal.length ? Math.round(media(conKcal.map((r) => Number(r.kcal)))) : null;
  const proteinaMedia = conProt.length ? Math.round(media(conProt.map((r) => Number(r.proteina_g)))) : null;
  // (quien no cuenta: cuantos dias dijo que si siguio su plan)
  const cumplidos = plan?.modo === 'sin_contar' ? r7.filter((r) => Number(r.cumplido) === 2).length : null;
  const fechasPeso = unicos(pesos.map((p) => p.fecha)).filter((f) => f <= hoy).sort();
  const ultimoPeso = fechasPeso.at(-1) || null;
  const pesadas7 = fechasPeso.filter((f) => f > sumarDias(hoy, -7)).length;
  const diasSinPeso = ultimoPeso ? diasEntre(ultimoPeso, hoy) : null;
  const primero = [...planes].sort((a, b) => (a.desde < b.desde ? -1 : 1))[0] || null;
  const rodado = !!primero && diasEntre(primero.desde, hoy) >= 7;   // la primera semana no cuenta para «apunta poco»
  const estado = !plan ? 'sin_plan' : cambios > 0 ? 'cambio' : rodado && dias7 < DIAS_POCO ? 'poco' : rodado && (diasSinPeso == null || diasSinPeso > DIAS_SIN_PESO) ? 'sin_peso' : 'bien';
  return { plan, objetivo, dias7, kcalMedia, proteinaMedia, cumplidos, pesadas7, ultimoPeso, diasSinPeso, cambios: Number(cambios) || 0, estado, diasPlan: plan ? diasEntre(plan.desde, hoy) : null };
}

// Las filas del equipo, delante quien necesita algo (y dentro de cada estado, por nombre)
export function ordenarNutricion(filas = []) {
  return [...filas].sort((a, b) => ESTADOS_NUTRI.indexOf(a.estado) - ESTADOS_NUTRI.indexOf(b.estado) || String(a.nombre).localeCompare(String(b.nombre), 'es'));
}
// Cuantos hay de cada estado: { sin_plan: 1, cambio: 0, ... }
export const cuentaNutricion = (filas = []) => Object.fromEntries(ESTADOS_NUTRI.map((e) => [e, filas.filter((f) => f.estado === e).length]));

// «Perder grasa · 1900 kcal · P 130 g» / «Sin contar» / ''
export function textoPlanEquipo(f) {
  if (!f?.plan) return '';
  const fase = NOMBRE_FASE[f.plan.fase] || '';
  if (f.plan.modo === 'sin_contar' || !f.objetivo) return [fase, 'sin contar'].filter(Boolean).join(' · ');
  return [fase, `${fmtKcal(f.objetivo.kcal)} kcal`, f.objetivo.proteina != null ? `P ${Math.round(f.objetivo.proteina)} g` : null].filter(Boolean).join(' · ');
}
// «5 de 7 días» y, si cuenta, «media 1820 kcal · P 124 g»; si no cuenta, «4 días con su plan»
export function textoApuntado(f) {
  const dias = `${f.dias7} de 7 días`;
  if (!f.plan || !f.dias7) return dias;
  if (f.plan.modo === 'sin_contar') return f.cumplidos != null ? `${dias} · ${f.cumplidos === 1 ? '1 día' : `${f.cumplidos} días`} con su plan` : dias;
  const cifras = [f.kcalMedia != null ? `media ${fmtKcal(f.kcalMedia)} kcal` : null, f.proteinaMedia != null ? `P ${f.proteinaMedia} g` : null].filter(Boolean).join(' · ');
  return cifras ? `${dias} · ${cifras}` : dias;
}
// «Pesadas: 4 esta semana» / «Sin pesarse desde hace 12 días» / «Sin pesos»
export function textoPesadas(f) {
  if (f.diasSinPeso == null) return 'Sin pesos';
  if (f.pesadas7 > 0) return f.pesadas7 === 1 ? '1 pesada en 7 días' : `${f.pesadas7} pesadas en 7 días`;
  return `Sin pesarse desde hace ${f.diasSinPeso} días`;
}
// Lo que pide: «Pide cambiar 2 recetas»
export const textoCambios = (f) => (f.cambios > 0 ? (f.cambios === 1 ? 'Pide cambiar 1 receta' : `Pide cambiar ${f.cambios} recetas`) : '');

// Quienes entran: los atletas en activo que llevan la nutricion con su coach (los de FBE Esencial tienen su panel)
export const conNutricionDeCoach = (filasPanel = []) => filasPanel.filter((r) => r.estado === 'activo' && r.servicio !== 'entrenamiento' && r.modalidad !== 'por_su_cuenta');

// ------------------------------------------------------------ contestar a la foto de un plato
// El coach contesta a un plato desde el menu del atleta: una frase de un toque o la suya, que le llega por el chat con
// de que plato habla. (No se guarda nada nuevo: es un mensaje.)
export const RESPUESTAS_PLATO = ['Buen plato', 'Así, perfecto', 'Le falta proteína', 'Le falta verdura', 'Ojo con la cantidad'];
export const LARGO_RESPUESTA_PLATO = 400;
// «Sobre tu plato del mar 8 dic (comida): Buen plato.»; con nombre, «Sobre tu comida del mar 8 dic («Pollo con arroz»): …»
export function mensajeDePlato(e, frase, { cuando = '', toma = '', sinNombre = 'Foto del plato' } = {}) {
  const t = String(frase || '').replace(/\s+/g, ' ').trim().slice(0, LARGO_RESPUESTA_PLATO);
  if (!t || !e) return '';
  const nombre = e.texto && e.texto !== sinNombre ? ` (\u00ab${e.texto}\u00bb)` : '';
  const donde = [toma ? toma.toLowerCase() : 'plato', cuando ? `del ${cuando}` : ''].filter(Boolean).join(' ');
  return `Sobre tu ${donde}${nombre}: ${t}${/[.!?\u2026]$/.test(t) ? '' : '.'}`;
}
