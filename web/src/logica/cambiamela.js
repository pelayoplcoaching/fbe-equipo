// (9/12/2026, nutrición: unir lo que hay) «Cámbiamela»: cambiar una comida del menú por otra parecida sin descuadrar el día.
// De las recetas que el atleta ya puede poner en esa comida (las de su recetario para esa toma, con el factor que les puso
// su coach, y las del equipo ajustadas a esa comida), las que más se acercan en kcal y en proteína a la que tenía. No toca
// el plan ni sus cifras: es el mismo menú que ya organiza él, con la búsqueda hecha. Lógica pura.
import { macrosDe } from './comidas.js';

const n0 = (x) => (x == null || x === '' || !Number.isFinite(Number(x)) ? null : Number(x));
// Lo lejos que queda: las kcal de diferencia más la proteína de diferencia en kcal (4 por gramo), para que a igualdad de
// kcal gane la que conserva la proteína
const lejos = (dk, dp) => Math.abs(dk) + 4 * Math.abs(dp ?? 0);

// entrada: la del menú ({ kcal, proteina_g, receta_id }); candidatas: [{ id, receta_id, receta, toma, factor }];
// excluir: ids de receta que no se ofrecen (las que ya están ese día). Devuelve todas las que tienen kcal, de la más
// parecida a la menos: [{ a, m, dk, dp }] (m: sus macros con su factor; dk y dp: lo que cambia frente a la que tenía)
export function parecidas(entrada, candidatas = [], { excluir = [] } = {}) {
  const k = n0(entrada?.kcal);
  if (k == null || !(k > 0)) return [];
  const p = n0(entrada?.proteina_g);
  const fuera = new Set([entrada?.receta_id, ...(excluir || [])].filter(Boolean));
  const vistas = new Set();
  const out = [];
  for (const a of candidatas || []) {
    if (!a?.receta || fuera.has(a.receta_id) || vistas.has(a.receta_id)) continue;
    const m = macrosDe(a.receta, a.factor || 1);
    if (n0(m.kcal) == null || !(m.kcal > 0)) continue;
    vistas.add(a.receta_id);
    const dk = Math.round(m.kcal - k);
    const dp = p == null || n0(m.proteina_g) == null ? null : Math.round(m.proteina_g - p);
    out.push({ a, m, dk, dp });
  }
  return out.sort((x, y) => lejos(x.dk, x.dp) - lejos(y.dk, y.dp) || String(x.a.receta.nombre).localeCompare(String(y.a.receta.nombre), 'es'));
}

const conSigno = (v) => (v > 0 ? `+${v}` : `−${Math.abs(v)}`);
// «+40 kcal · −3 g de proteína», «Mismas kcal · +2 g de proteína», «Mismas kcal y misma proteína»
export function textoDiferencia({ dk, dp } = {}) {
  if (dk == null) return '';
  if (dk === 0 && (dp == null || dp === 0)) return dp == null ? 'Mismas kcal' : 'Mismas kcal y misma proteína';
  const partes = [dk === 0 ? 'Mismas kcal' : `${conSigno(dk)} kcal`];
  if (dp != null) partes.push(dp === 0 ? 'misma proteína' : `${conSigno(dp)} g de proteína`);
  return partes.join(' · ');
}
