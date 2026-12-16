// (tanda de diciembre, 14/12/2026) Lo nuevo de «Tu año»: frente al año anterior y tu tipo de atleta (ui/atleta/TuAnio.jsx).
import { resumenAnio } from './anio.js';
import { num } from './calculos.js';

// (tanda de diciembre) «Frente a 2025»: el año anterior hasta el mismo día (en diciembre, el año en curso va por la
// mitad de su último mes: se compara con el mismo tramo), con sus mismos datos (api.datosMes trae toda la historia).
// Solo si el año anterior tuvo al menos 4 sesiones (como la tarjeta de Hoy).
export function frenteAnio(d, r) {
  if (!r || r.vacio) return null;
  const antes = resumenAnio(d, r.anio - 1, `${r.anio - 1}${String(r.hasta).slice(4)}`);
  if (antes.sesiones < 4) return null;
  const fila = (id, etq, a, b) => ({ id, etq, antes: a, ahora: b, dif: Math.round((b - a) * 10) / 10 });
  return {
    anio: r.anio - 1, tramo: String(r.hasta).slice(5) !== '12-31', hasta: antes.hasta,
    filas: [
      fila('sesiones', 'Sesiones', antes.sesiones, r.sesiones),
      fila('dias', 'Días entrenando', antes.dias, r.dias),
      fila('tonelaje', 'Toneladas', Math.round(antes.tonelaje / 100) / 10, Math.round(r.tonelaje / 100) / 10),
      fila('records', 'Récords', antes.records, r.records),
      fila('racha', 'Mejor racha (semanas)', antes.mejorRacha, r.mejorRacha),
    ],
  };
}

// (tanda de diciembre) Tu tipo de atleta del año, con tus propios datos (nunca frente a otros): constancia (3 de cada 4
// semanas con plan completas, con 8 semanas o más), fuerza (12 récords, uno al mes de media, o +10 % de 1RM estimado en un
// ejercicio) o volumen (lo que queda: lo que has movido). Si cumple dos, el que más pasa de su marca.
export function tipoDeAtleta(r) {
  if (!r || r.vacio || r.sesiones < 4) return null;
  const pl = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  const coma = (v) => String(v).replace('.', ',');
  const ratio = r.semanasConPlan >= 8 ? r.semanasCompletas / r.semanasConPlan : 0;
  const c = ratio / 0.75;
  const f = Math.max((r.records || 0) / 12, (r.progreso?.pct || 0) / 10);
  if (c >= 1 && c >= f) return { id: 'constancia', titulo: 'Constante', texto: `Completaste ${r.semanasCompletas} de tus ${r.semanasConPlan} semanas con plan.` };
  if (f >= 1) {
    const rec = r.records >= 12 ? pl(r.records, 'récord', 'récords') : '';
    const sube = r.progreso && r.progreso.pct >= 10 ? `+${coma(r.progreso.pct)} % de 1RM estimado en ${r.progreso.ejercicio}` : '';
    return { id: 'fuerza', titulo: 'De fuerza', texto: `${[rec, sube].filter(Boolean).join(' y ')}.`.replace(/^./, (x) => x.toUpperCase()) };
  }
  return { id: 'volumen', titulo: 'De volumen', texto: `${num(Math.round(r.tonelaje / 100) / 10, 1)} toneladas en ${pl(r.series, 'serie', 'series')}.` };
}
