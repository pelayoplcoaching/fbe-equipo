// (24/12/2026, encargo de Pelayo) Cada ejercicio en dos posiciones: cómo empieza la repetición y hasta dónde llega. La que ya había es
// una de las dos; la otra se llama igual con «--inicio» o «--final» detrás (datos/imagenes-posiciones.json, scripts/posiciones/).
// → { inicio, final } (las dos ilustraciones), o null si ese ejercicio aún no tiene la segunda: todo sigue como estaba.
// (el 26 trae las dos: el dibujo nuevo se ve algo más lejos, y para que al cambiar no salte va con el suyo a esa misma distancia)
export function posicionesDe(id, lista) {
  if (!id || !lista) return null;
  const de = (x) => (lista[`${id}--${x}`] ? `${id}--${x}` : null), inicio = de('inicio'), final = de('final');
  return inicio || final ? { inicio: inicio || id, final: final || id } : null;
}
