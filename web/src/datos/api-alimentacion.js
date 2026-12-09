// (9/12/2026) Lo que necesita la sección Alimentación de Protocolos: tu ración de proteína (de tu plan de comida o, sin plan, de
// tu último peso) y los hábitos de comida que te haya puesto tu coach (Proteína, Fruta y verdura) con lo de hoy (el del agua,
// aparte y más pequeño, en datos/api-agua.js, para la tarjeta de Hoy). Solo lee: nada de aquí cambia tu plan. Lo que no se
// pueda leer se queda vacío (la pantalla dice lo de siempre).
import { fechaMadrid } from '../logica/fechas.js';
import { racionProteina } from '../logica/alimentacion.js';

// El plan que vale hoy: el último que empieza hoy o antes (como planVigente de logica/nutricion.js, sin arrastrarla aquí)
const vigente = (planes = [], hoy) => (planes || []).reduce((m, p) => (p.desde <= hoy && (!m || p.desde > m.desde) ? p : m), null);
const HABITOS_COMIDA = { proteina: (h) => h.icono === 'proteina' && h.tipo !== 'si_no', verdura: (h) => h.icono === 'verdura' && h.tipo !== 'si_no' };
const vivos = (xs) => (xs || []).filter((h) => h.activo !== false);
export const deHoy = async (b, ids, hoy) => (ids.length ? (await b.select('registros_habito', { in: { habito_id: ids }, eq: { fecha: hoy } }).catch(() => [])) || [] : []);
export const conHoy = (h, regs) => ({ id: h.id, nombre: h.nombre, objetivo: h.objetivo, unidad: h.unidad, icono: h.icono, tipo: h.tipo, sentido: h.sentido,
  hoy: regs.find((r) => r.habito_id === h.id)?.valor ?? null });

// { racion: { g, de } | null, conPlan, habitos: { proteina?, verdura? } }
export async function leerAlimentacion(b, atletaId, hoy = fechaMadrid()) {
  if (!b || !atletaId) return { racion: null, conPlan: false, habitos: {} };
  const [planes, pesos, comidas, habitos] = await Promise.all([
    b.select('planes_nutricion', { eq: { atleta_id: atletaId }, order: [['desde', 'asc']] }).catch(() => []),
    b.select('pesos', { eq: { atleta_id: atletaId }, order: [['fecha', 'desc']], limit: 1 }).catch(() => []),
    b.select('comidas_atleta', { eq: { atleta_id: atletaId } }).catch(() => []),
    b.select('habitos', { eq: { atleta_id: atletaId } }).catch(() => []),
  ]);
  const plan = vigente(planes, hoy);
  const tomas = Array.isArray(comidas?.[0]?.tomas) && comidas[0].tomas.length ? comidas[0].tomas.length : null;
  const racion = racionProteina({ plan, kg: pesos?.[0]?.kg, tomas: plan?.tomas ?? tomas });
  const v = vivos(habitos);
  const elegidos = Object.entries(HABITOS_COMIDA).map(([k, f]) => [k, v.find(f) || null]).filter(([, h]) => h);
  const regs = await deHoy(b, elegidos.map(([, h]) => h.id), hoy);
  return { racion, conPlan: !!plan, habitos: Object.fromEntries(elegidos.map(([k, h]) => [k, conHoy(h, regs)])) };
}
