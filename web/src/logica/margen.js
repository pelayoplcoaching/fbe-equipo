// (4/12/2026, capítulo de nutrición, cardio y suplementos, punto 4; frases aprobadas por Pelayo a las 11:08) El margen, a la
// vista, donde se apunta la comida: qué cuenta como «clavado» y la media de la semana, que es la que manda. Solo texto: no
// cambia ningún cálculo. Lógica pura.
import { planVigente, objetivoDelDia, fmtKcal } from './nutricion.js';

export const MARGEN = { kcal: 100, proteina: 15 };
export const TEXTO_MARGEN = `A menos de ${MARGEN.kcal} kcal y de ${MARGEN.proteina} g de proteína de tu objetivo: clavado.`;
const masDias = (f, n) => new Date(Date.parse(`${f}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const lunesDe = (f) => masDias(f, -((new Date(Date.parse(`${f}T12:00:00Z`)).getUTCDay() + 6) % 7));
// La media de la semana de ese día, con lo apuntado de lunes a ese día (días con kcal y con plan que las cuente): lo comido
// frente a lo que tocaba esos mismos días. registros: [{ fecha, kcal }]; planes; entrenos: Set de fechas
export function mediaSemana({ registros = [], planes = [], entrenos = new Set(), dia } = {}) {
  if (!dia) return null;
  const desde = lunesDe(dia);
  const dias = (registros || []).filter((x) => x.fecha >= desde && x.fecha <= dia && x.kcal != null)
    .map((x) => ({ x, o: objetivoDelDia(planVigente(planes, x.fecha), entrenos.has(x.fecha), x.fecha) })).filter(({ o }) => o?.kcal != null);
  if (!dias.length) return null;
  const media = (xs) => Math.round(xs.reduce((t, v) => t + v, 0) / xs.length);
  return { dias: dias.length, comido: media(dias.map(({ x }) => Number(x.kcal))), objetivo: media(dias.map(({ o }) => Number(o.kcal))) };
}
export const textoMedia = (m) => (m ? `Lo que cuenta es la media de la semana: llevas ${fmtKcal(m.comido)} de ${fmtKcal(m.objetivo)}.` : null);
