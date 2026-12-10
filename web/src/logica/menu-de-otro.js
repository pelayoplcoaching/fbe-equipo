// (9/12/2026, nutricion, tanda 5: para el coach) Traer a un atleta el menu de la semana de otro: el coach monta una
// semana una vez y la reparte, ajustada a las kcal de cada uno. Las cantidades se escalan con la relacion entre las kcal
// de sus planes (si los dos cuentan kcal; si no, tal cual); lo que ya estaba en la semana de destino se queda. Las recetas
// que el otro no tiene en su recetario se le asignan a la vez, con el factor ya ajustado. Funciones puras, probadas en
// test/nutricion-coach.test.mjs.
import { copiarMenu } from './comidas.js';
import { planVigente, objetivoDelDia } from './nutricion.js';

export const K_MIN = 0.5, K_MAX = 2;   // fuera de aqui, el menu de uno no vale para el otro: se trae tal cual y se avisa

// La relacion entre las kcal de los dos planes: { k, deKcal, aKcal, fuera } (k = 1 si alguno no cuenta kcal)
export function ajusteEntre(planesOrigen = [], planesDestino = [], hoy) {
  const de = objetivoDelDia(planVigente(planesOrigen, hoy), true)?.kcal || null;
  const a = objetivoDelDia(planVigente(planesDestino, hoy), true)?.kcal || null;
  if (!(de > 0) || !(a > 0)) return { k: 1, deKcal: de, aKcal: a, fuera: false };
  const bruto = a / de;
  if (bruto < K_MIN || bruto > K_MAX) return { k: 1, deKcal: de, aKcal: a, fuera: true };
  return { k: Math.round(bruto * 20) / 20, deKcal: de, aKcal: a, fuera: false };
}

const r0 = (x, k) => (x == null ? null : Math.round(Number(x) * k));
const r1 = (x, k) => (x == null ? null : Math.round(Number(x) * k * 10) / 10);

// Las filas que se anaden al menu de destino (sin atleta_id): las del otro en esa semana, escaladas, en las comidas vacias
export function filasDeOtro(origen = [], destino = [], lunes, k = 1) {
  // (solo las comidas que el de destino tiene vacias: lo que ya tenga ese dia en esa comida se queda como esta)
  const ya = new Set(destino.map((e) => `${e.fecha}|${e.toma}`));
  return copiarMenu(origen, lunes, lunes)
    .filter((f) => !ya.has(`${f.fecha}|${f.toma}`))
    .map((f) => ({ ...f, kcal: r0(f.kcal, k), proteina_g: r1(f.proteina_g, k), carbos_g: r1(f.carbos_g, k), grasa_g: r1(f.grasa_g, k) }));
}

// Las recetas de esas filas que el de destino no puede ver (ni asignadas ni del equipo), con la comida y el factor
// con que asignarselas: [{ receta_id, tomas: [...], factor }]
export function asignacionesQueFaltan(filas = [], { asignadasOrigen = [], asignadasDestino = [], delEquipo = [] } = {}, k = 1) {
  const tiene = new Set([...asignadasDestino.map((a) => a.receta_id), ...delEquipo]);
  const factorOrigen = {};
  for (const a of asignadasOrigen) factorOrigen[a.receta_id] = factorOrigen[a.receta_id] ?? (Number(a.factor) || 1);
  const faltan = new Map();
  for (const f of filas) {
    if (!f.receta_id || tiene.has(f.receta_id)) continue;
    const x = faltan.get(f.receta_id) || { receta_id: f.receta_id, tomas: [], factor: Math.min(5, Math.max(0.25, Math.round((factorOrigen[f.receta_id] ?? 1) * k * 20) / 20)) };
    if (!x.tomas.includes(f.toma)) x.tomas.push(f.toma);
    faltan.set(f.receta_id, x);
  }
  return [...faltan.values()];
}

// «18 comidas traídas del menú de Ana, ajustadas de 2.200 a 1.900 kcal» / «Nada que traer…»
export function textoTraido(n, nombre, ajuste, fmt = (x) => String(x)) {
  if (!n) return `Nada que traer: ${nombre} no tiene menú esa semana o ya estaba aquí`;
  const base = `${n === 1 ? '1 comida traída' : `${n} comidas traídas`} del menú de ${nombre}`;
  if (ajuste?.fuera) return `${base}, sin ajustar (sus kcal son muy distintas: revísalo)`;
  return ajuste && ajuste.k !== 1 ? `${base}, ajustadas de ${fmt(ajuste.deKcal)} a ${fmt(ajuste.aKcal)} kcal` : base;
}
