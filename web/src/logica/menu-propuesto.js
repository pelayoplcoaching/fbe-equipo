// (9/12/2026, nutricion, tanda 4: FBE Esencial; N3 de «claude/nutricion-motor-reglas.md») La propuesta de menu para quien no
// tiene recetas puestas por un coach: «Rellenar la semana» (logica/rellenar) trabaja con el recetario del atleta, y quien va
// por su cuenta no tiene. Aqui se le monta uno con las recetas del recetario del equipo: para cada comida que no tenga
// recetas suyas, las que mejor le van, ya ajustadas a las kcal de esa comida (ajusteParaTi). Fuera las que llevan lo que no
// come, las que no van con su forma de comer y las salsas, basicos y caprichos; delante las que llegan a su proteina de esa
// comida y las que llevan lo que le gusta. El resto (variedad, no repetir, cocinar para dos dias) lo hace rellenarSemana.
// Logica pura.
import { ordenarTomas, macrosDe } from './comidas.js';
import { sinAjuste, kcalDeLaToma, PESO_TOMA, llevaAlgo } from './recetario-equipo.js';
import { alimentosDeReceta, limpiarAlimentos, recetasParaTi } from './tus-alimentos.js';

export const CANDIDATAS_PRINCIPAL = 10;   // comida y cena: da para una semana variada
export const CANDIDATAS_LIGERA = 6;       // desayuno, media manana, merienda y recena
export const MIN_SUYAS = 1;               // con alguna receta suya para esa comida, manda la suya (se la puso su coach)
const PRINCIPALES = ['comida', 'cena'];

// La proteina que toca en una comida: la del dia repartida como las kcal (PESO_TOMA), entre las comidas que hace
export function proteinaDeLaToma(proteinaDia, toma, tomas = []) {
  const suyas = ordenarTomas(tomas || []);
  if (!(Number(proteinaDia) > 0) || !suyas.includes(toma)) return null;
  const total = suyas.reduce((s, t) => s + PESO_TOMA[t], 0);
  return Math.round(Number(proteinaDia) * PESO_TOMA[toma] / total);
}

// Las candidatas del recetario del equipo para una comida, de mejor a peor: [{ receta, factor, kcal, proteina, gusta: [ids], nota }]
//   ajuste(receta, toma) -> { factor } | null (ajusteParaTi con sus tomas y sus kcal); sin el, la racion tal cual
export const DESVIO_MAX = 0.15;   // lo mas que una candidata puede alejarse de las kcal de su comida
export const MIN_ENCAJAN = 2;      // con menos que encajen, se proponen todas
export function candidatasDeEquipo(equipo = [], toma, { tomas = [], kcalDia = null, proteinaDia = null, ajuste = null, alimentos = null, forma = 'omnivora', noComo = [], favoritas = null } = {}) {
  const { si, no } = limpiarAlimentos(alimentos || {});
  const favs = favoritas instanceof Set ? favoritas : new Set(favoritas || []);
  const kcalToma = kcalDeLaToma(kcalDia, toma, tomas);
  const protToma = proteinaDeLaToma(proteinaDia, toma, tomas);
  const validas = recetasParaTi(equipo.filter((r) => (r.tomas || []).includes(toma) && Number(r.kcal) > 0 && !sinAjuste(r)), { no, forma })
    .filter((r) => !llevaAlgo(r, noComo));
  return validas.map((r) => {
    const factor = (ajuste ? ajuste(r, toma)?.factor : null) || 1;
    const m = macrosDe(r, factor, 1);
    const gusta = si.length ? alimentosDeReceta(r, si) : [];
    const desvio = kcalToma ? Math.abs(Number(m.kcal) - kcalToma) / kcalToma : 0;
    const falta = protToma ? Math.max(0, protToma - Number(m.proteina_g || 0)) / protToma : 0;
    // (una racion muy estirada o muy encogida deja de ser esa receta: mejor otra que encaje sin tanto ajuste)
    const escala = Math.max(0, factor - 1.75, 0.6 - factor);
    const nota = Math.min(3, gusta.length) * 0.6 - desvio * 4 - falta * 4 - escala * 2 + (favs.has(r.id) ? 0.5 : 0);
    return { receta: r, factor, kcal: Number(m.kcal), proteina: Number(m.proteina_g || 0), gusta, favorita: favs.has(r.id), nota, desvio };
  }).sort((a, b) => (b.nota - a.nota) || String(a.receta.nombre).localeCompare(String(b.receta.nombre), 'es'));
}

// El recetario con el que rellenar: el suyo, y en las comidas sin recetas suyas, las mejores del equipo como si fueran suyas.
// Devuelve el recetario (misma forma que api.recetario) con { delEquipo: [tomas rellenadas con el equipo], sinNada: [tomas
// sin ninguna receta que le valga] }. Si no hay nada que anadir, el mismo recetario.
export function recetarioParaRellenar(recetario, opciones = {}) {
  const equipo = opciones.equipo || recetario?.equipo || [];
  const tomas = ordenarTomas(recetario?.tomas || []);
  if (!recetario || !equipo.length || !tomas.length) return recetario;
  const porToma = { ...(recetario.porToma || {}) };
  const delEquipo = [], sinNada = [];
  for (const t of tomas) {
    if ((porToma[t] || []).length >= MIN_SUYAS) continue;
    const n = PRINCIPALES.includes(t) ? CANDIDATAS_PRINCIPAL : CANDIDATAS_LIGERA;
    const todas = candidatasDeEquipo(equipo, t, { ...opciones, tomas });
    // (la racion tiene tope: una receta que ni estirada llega a las kcal de esa comida dejaria el dia corto. Si hay bastantes
    // que encajan, solo esas)
    const encajan = todas.filter((c) => c.desvio <= DESVIO_MAX);
    const cs = (encajan.length >= MIN_ENCAJAN ? encajan : todas).slice(0, n);
    if (!cs.length) { sinNada.push(t); continue; }
    porToma[t] = cs.map((c) => ({ id: `equipo-${c.receta.id}`, receta_id: c.receta.id, receta: c.receta, toma: t, factor: c.factor, favorita: c.favorita, variante: null, nota: null, gusta: c.gusta }));
    delEquipo.push(t);
  }
  if (!delEquipo.length && !sinNada.length) return recetario;
  return { ...recetario, porToma, delEquipo, sinNada };
}
