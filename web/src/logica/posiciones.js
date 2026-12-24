// (24/12/2026, encargo de Pelayo) Cada ejercicio en dos posiciones: cómo empieza la repetición y hasta dónde llega. La que ya había es
// una de las dos; la otra se llama igual con «--inicio» o «--final» detrás (datos/imagenes-posiciones.json, scripts/posiciones/).
// → { inicio, final } (las dos ilustraciones), o null si ese ejercicio aún no tiene la segunda: todo sigue como estaba.
export function posicionesDe(id, lista) {
  if (!id || !lista) return null;
  if (lista[`${id}--inicio`]) return { inicio: `${id}--inicio`, final: id };
  if (lista[`${id}--final`]) return { inicio: id, final: `${id}--final` };
  return null;
}
