// (9/12/2026, nutricion, tanda 5: para el coach) La semana de un atleta, de un vistazo: sin contar nutrientes, cuantas
// de sus comidas y cenas llevan verdura, cuantos dias hay fruta, cuantas veces hay legumbre y pescado, y la proteina
// media de sus comidas principales. Solo cuenta lo que hay en el menu: no pone nota ni objetivos. Los alimentos se
// reconocen como en «Tus alimentos» (logica/alimentos.js): por el nombre y los ingredientes de la receta, o por lo
// escrito a mano. Funciones puras, probadas en test/nutricion-coach.test.mjs.
import { ALIMENTOS, alimentosDeReceta } from './tus-alimentos.js';

const GRUPO = Object.fromEntries(ALIMENTOS.map((a) => [a[0], a[2]]));
const PRINCIPALES = ['comida', 'cena'];
export const MIN_PRINCIPALES = 4;   // con menos comidas y cenas en el menu, no se resume (no diria nada)

// Los grupos de alimentos de una entrada del menu (con su receta, si la tiene; si no, por su texto)
export function gruposDeEntrada(e, recetas = {}) {
  const r = e?.receta_id ? recetas[e.receta_id] : null;
  const ids = alimentosDeReceta(r || { nombre: e?.texto || '', ingredientes: [] });
  return { ids, grupos: [...new Set(ids.map((id) => GRUPO[id]))] };
}

// { dias, principales, conVerdura, diasFruta, legumbre, pescado, proteinaPrincipal } | null si hay poco menu
export function calidadSemana(entradas = [], recetas = []) {
  const R = Object.fromEntries(recetas.map((r) => [r.id, r]));
  const tomas = new Map();   // «fecha|toma» -> { toma, fecha, grupos, ids, proteina, sinDato }
  for (const e of entradas) {
    if (e.fuera) continue;
    const k = `${e.fecha}|${e.toma}`;
    const t = tomas.get(k) || { fecha: e.fecha, toma: e.toma, grupos: new Set(), ids: new Set(), proteina: 0, sinDato: false };
    const g = gruposDeEntrada(e, R);
    g.grupos.forEach((x) => t.grupos.add(x)); g.ids.forEach((x) => t.ids.add(x));
    if (e.proteina_g == null) t.sinDato = true; else t.proteina += Number(e.proteina_g) || 0;
    tomas.set(k, t);
  }
  const todas = [...tomas.values()];
  const princ = todas.filter((t) => PRINCIPALES.includes(t.toma));
  if (princ.length < MIN_PRINCIPALES) return null;
  const dias = new Set(todas.map((t) => t.fecha));
  const conProt = princ.filter((t) => !t.sinDato && t.proteina > 0);
  return {
    dias: dias.size, principales: princ.length,
    conVerdura: princ.filter((t) => t.grupos.has('verduras')).length,
    diasFruta: new Set(todas.filter((t) => t.grupos.has('frutas')).map((t) => t.fecha)).size,
    legumbre: todas.filter((t) => [...t.ids].some((id) => GRUPO[id] === 'legumbres' && id !== 'tofu')).length,
    pescado: todas.filter((t) => t.grupos.has('pescado')).length,
    proteinaPrincipal: conProt.length ? Math.round(conProt.reduce((s, t) => s + t.proteina, 0) / conProt.length) : null,
  };
}

const veces = (n) => (n === 1 ? '1 vez' : `${n} veces`);
// Sus lineas: [{ clave, titulo, valor }]
export function lineasCalidad(c) {
  if (!c) return [];
  return [
    { clave: 'verdura', titulo: 'Verdura', valor: `en ${c.conVerdura} de ${c.principales} comidas y cenas` },
    { clave: 'fruta', titulo: 'Fruta', valor: `${c.diasFruta} de ${c.dias} días` },
    { clave: 'legumbre', titulo: 'Legumbre', valor: veces(c.legumbre) },
    { clave: 'pescado', titulo: 'Pescado', valor: veces(c.pescado) },
    ...(c.proteinaPrincipal != null ? [{ clave: 'proteina', titulo: 'Proteína', valor: `${c.proteinaPrincipal} g de media por comida o cena` }] : []),
  ];
}
