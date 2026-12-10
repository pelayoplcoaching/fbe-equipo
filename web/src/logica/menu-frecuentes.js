// (9/12/2026, nutrición: unir lo que hay) «Lo que sueles poner»: al añadir algo a una comida del menú, lo que el atleta puso
// ayer en esa misma comida y lo que más ha repetido en ella las últimas semanas, para ponerlo de un toque con sus raciones
// y sus cifras de entonces. Sale de su propio menú; no propone nada nuevo. Lógica pura.
export const SEMANAS_FRECUENTES = 4;
const normal = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const ayerDe = (f) => new Date(Date.parse(`${f}T12:00:00Z`) - 864e5).toISOString().slice(0, 10);
const clave = (e) => (e.receta_id ? `r:${e.receta_id}` : `t:${normal(e.texto)}`);

// entradas: su menú de las semanas de antes; toma y fecha: dónde va a añadir; yaPuesto: lo que ya tiene ese día en esa comida.
// Devuelve hasta n: [{ e (la última vez que lo puso), veces, ayer }], primero lo de ayer y luego lo más repetido (dos veces o más)
export function frecuentesDe(entradas = [], toma, { fecha, n = 3, yaPuesto = [] } = {}) {
  if (!toma || !fecha) return [];
  const ya = new Set((yaPuesto || []).map(clave));
  const ayer = ayerDe(fecha);
  const grupos = new Map();
  for (const e of entradas || []) {
    // (lo de comer fuera y lo que nació de una foto son de aquel día: no se repiten)
    if (!e || e.toma !== toma || !(e.fecha < fecha) || e.fuera || (e.con_foto && !e.receta_id) || !String(e.texto || '').trim()) continue;
    const k = clave(e);
    if (ya.has(k)) continue;
    const g = grupos.get(k) || { e, veces: 0, ayer: false };
    g.veces += 1;
    if (e.fecha >= g.e.fecha) g.e = e;
    if (e.fecha === ayer) g.ayer = true;
    grupos.set(k, g);
  }
  return [...grupos.values()].filter((g) => g.ayer || g.veces >= 2)
    .sort((a, b) => Number(b.ayer) - Number(a.ayer) || b.veces - a.veces || (a.e.fecha < b.e.fecha ? 1 : -1)).slice(0, n);
}
export const textoVeces = (g) => (g.ayer ? (g.veces > 1 ? `Ayer · ${g.veces} veces` : 'Ayer') : `${g.veces} veces`);

// La fila que se vuelve a poner: lo mismo, en la fecha y la comida nuevas, sin marcar. conReceta: si esa receta sigue en su
// recetario (o en el del equipo); si no, va como texto, con sus cifras
export function filaRepetida(e, { fecha, toma, conReceta = false } = {}) {
  return { fecha, toma, receta_id: conReceta && e.receta_id ? e.receta_id : null, texto: String(e.texto || '').trim().slice(0, 120), raciones: Number(e.raciones) || 1,
    kcal: e.kcal ?? null, proteina_g: e.proteina_g ?? null, carbos_g: e.carbos_g ?? null, grasa_g: e.grasa_g ?? null, hecho: false, orden: 0 };
}
